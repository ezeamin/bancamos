"use client";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action } from "@/domain/actions";
import type { Player, Room } from "@/domain/types";
import { ActionError, act } from "./api";
import { firebase, guest, reconnect, type WebConfig } from "./firebase";

export type Seat = "loading" | "out" | "in" | "kicked" | "ended" | "offline";

export type RoomState = {
  seat: Seat;
  uid: string;
  room: Room | null;
  /** Everybody who sat at the table, including those who left (their votes still show a name). */
  players: Player[];
  myVote: { seq: number; value: boolean } | null;
};

/** A table that came with a server answer. */
export type Seed = { uid: string; room: Room; players: Player[] };

/** The card number grows with every change of phase except the reveal, which only moves the time. */
const isNewer = (a: Room, b: Room | null) =>
  !b || a.code !== b.code || a.seq > b.seq || (a.seq === b.seq && a.updatedAt >= b.updatedAt);

const bySeat = (players: Player[]) => [...players].sort((a, b) => a.joinedAt - b.joinedAt);
/** Everything about the players that shows on the screen, to compare two lists. */
const print = (players: Player[]) =>
  bySeat(players)
    .map((p) => [p.uid, p.name, p.status, p.active, p.votedSeq, p.phrases].join())
    .join("|");

const LAG_MS = 3000;
/** How often the phone checks the table with the server, and when it relaxes. */
const CHECK_MS = 4000;
const CHECK_IDLE_MS = 30_000;
const IDLE_AFTER_MS = 3 * 60_000;

const initial: RoomState = { seat: "loading", uid: "", room: null, players: [], myVote: null };

export function useRoom(config: WebConfig, code: string, seed?: Seed) {
  const [state, setState] = useState<RoomState>(() =>
    seed ? { ...initial, ...seed, players: bySeat(seed.players), seat: "in" } : initial,
  );
  /** What the live connection delivered last, and how many times it spoke. */
  const live = useRef<{ room: Room | null; players: Player[]; heard: number }>({
    room: null,
    players: [],
    heard: 0,
  });

  /**
   * Runs an action. If its answer brings the table, shows it; and if the live connection is still
   * behind after a moment, opens it again. Resolves to whether the answer brought the table.
   */
  const ask = useCallback(
    async (action: Action) => {
      const heard = live.current.heard;
      const { uid, room, players } = await act(config, action);
      if (!room || !players) return false;
      const quiet = () => live.current.heard === heard;
      const fresh = quiet(); // otherwise the live list may be newer than this answer
      setState((s) => {
        const newest = isNewer(room, s.room) ? room : s.room;
        if (!fresh) return s.room ? { ...s, room: newest } : s;
        return { ...s, uid, seat: "in", room: newest, players: bySeat(players) };
      });
      const { room: known, players: list } = live.current;
      const behind = !known || !isNewer(known, room) || print(list) !== print(players);
      if (fresh && behind) {
        setTimeout(() => quiet() && void reconnect(config).catch(() => {}), LAG_MS);
      }
      return true;
    },
    [config],
  );

  // A stalled connection looks just like a quiet table, so the phone checks now and then. While
  // voting there is no need: the clock already makes every phone ask.
  const phase = state.room?.phase;
  const sitting = state.seat === "in";
  const watching = state.seat === "loading" || (sitting && phase !== "voting");
  const seats = state.players.length;
  useEffect(() => {
    if (!watching) return;
    const since = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const plan = () => {
      const idle = Date.now() - since > IDLE_AFTER_MS;
      timer = setTimeout(check, idle ? CHECK_IDLE_MS : CHECK_MS);
    };
    const check = async () => {
      if (document.visibilityState === "visible") {
        const lost = await ask({ type: "look", code }).then(
          (seated) => !seated,
          (e) => e instanceof ActionError && e.code === "gone",
        );
        // I am out and the live connection did not say so: it is the one that knows why
        if (lost && sitting && !stopped) void reconnect(config).catch(() => {});
      }
      if (!stopped) plan();
    };
    plan();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [config, watching, sitting, phase, seats, ask, code]);

  // Phones cut connections while the screen is off, another app is open or the network changes.
  useEffect(() => {
    let last = 0;
    const back = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 1000) return;
      last = Date.now();
      void reconnect(config).catch(() => {});
      void ask({ type: "look", code }).catch(() => {});
    };
    const restored = (e: PageTransitionEvent) => e.persisted && back();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    window.addEventListener("pageshow", restored);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
      window.removeEventListener("pageshow", restored);
    };
  }, [config, code, ask]);

  useEffect(() => {
    let stopped = false;
    let table: (() => void)[] = [];
    let mySeat: (() => void) | undefined;
    const patch = (p: Partial<RoomState>) => !stopped && setState((s) => ({ ...s, ...p }));
    const closeTable = () => {
      table.forEach((off) => off());
      table = [];
    };

    void (async () => {
      try {
        const user = await guest(config);
        if (stopped) return;
        const { db } = firebase(config);
        const roomDoc = doc(db, "rooms", code);
        patch({ uid: user.uid });
        void act(config, { type: "hello" }).catch(() => {}); // clock sync, wakes the server

        // My own seat decides what I may see; the table opens only while I am sitting.
        let wasIn = false;
        mySeat = onSnapshot(
          doc(roomDoc, "players", user.uid),
          (snap) => {
            const status = snap.data()?.status as Player["status"] | undefined;
            if (status !== "in") {
              if (!snap.exists() && snap.metadata.fromCache) return;
              closeTable();
              live.current.heard++; // an answer asked before this must not seat me again
              patch({
                seat: status === "kicked" ? "kicked" : wasIn && !snap.exists() ? "ended" : "out",
                room: null,
              });
              wasIn = false;
              return;
            }
            wasIn = true;
            if (table.length) return;
            const ignore = () => {}; // my seat's listener already tells what happened
            table = [
              onSnapshot(
                roomDoc,
                (s) => {
                  if (stopped || !s.exists()) return;
                  const room = s.data() as Room;
                  live.current.room = room;
                  if (!s.metadata.fromCache) live.current.heard++;
                  setState((old) => ({
                    ...old,
                    seat: "in",
                    room: isNewer(room, old.room) ? room : old.room,
                  }));
                },
                ignore,
              ),
              onSnapshot(
                collection(roomDoc, "players"),
                { includeMetadataChanges: true },
                (s) => {
                  // the phone's own copy may be old or hold only my seat: wait for the server's
                  if (stopped || s.metadata.fromCache) return;
                  const players = bySeat(s.docs.map((d) => d.data() as Player));
                  live.current.players = players;
                  live.current.heard++;
                  patch({ players });
                },
                ignore,
              ),
              onSnapshot(
                doc(roomDoc, "votes", user.uid),
                (s) =>
                  patch({
                    myVote: (s.data() as { seq: number; value: boolean } | undefined) ?? null,
                  }),
                ignore,
              ),
            ];
          },
          () => patch({ seat: "offline" }),
        );
      } catch {
        patch({ seat: "offline" });
      }
    })();

    return () => {
      stopped = true;
      mySeat?.();
      closeTable();
    };
  }, [config, code]);

  return { ...state, ask };
}
