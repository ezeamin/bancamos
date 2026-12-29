"use client";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Player, Room } from "@/domain/types";
import { act } from "./api";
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

/** The card number grows with every change of phase except the reveal, which only moves the time. */
const isNewer = (a: Room, b: Room | null) =>
  !b || a.code !== b.code || a.seq > b.seq || (a.seq === b.seq && a.updatedAt >= b.updatedAt);

const LAG_MS = 3000;
const AWAY_MS = 10_000;

const initial: RoomState = { seat: "loading", uid: "", room: null, players: [], myVote: null };

export function useRoom(config: WebConfig, code: string) {
  const [state, setState] = useState<RoomState>(initial);
  const live = useRef<Room | null>(null); // the last room the live connection delivered

  /** Takes a room that came with a server answer. If the live connection stays behind, reopens it. */
  const catchUp = useCallback(
    (room: Room) => {
      setState((s) => (s.room && isNewer(room, s.room) ? { ...s, room } : s));
      if (live.current && isNewer(live.current, room)) return;
      setTimeout(() => {
        if (live.current && !isNewer(live.current, room)) void reconnect(config).catch(() => {});
      }, LAG_MS);
    },
    [config],
  );

  // Phones cut connections while the screen is off or another app is open.
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) void reconnect(config).catch(() => {});
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [config]);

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
                  live.current = room;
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
                (s) =>
                  patch({
                    players: s.docs
                      .map((d) => d.data() as Player)
                      .sort((a, b) => a.joinedAt - b.joinedAt),
                  }),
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

  return { ...state, catchUp };
}
