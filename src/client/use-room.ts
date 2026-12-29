"use client";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { Player, Room } from "@/domain/types";
import { act } from "./api";
import { firebase, guest, type WebConfig } from "./firebase";

export type Seat = "loading" | "out" | "in" | "kicked" | "ended" | "offline";

export type RoomState = {
  seat: Seat;
  uid: string;
  room: Room | null;
  /** Everybody who sat at the table, including those who left (their votes still show a name). */
  players: Player[];
  myVote: { seq: number; value: boolean } | null;
};

const initial: RoomState = { seat: "loading", uid: "", room: null, players: [], myVote: null };

export function useRoom(config: WebConfig, code: string): RoomState {
  const [state, setState] = useState<RoomState>(initial);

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
                (s) => s.exists() && patch({ seat: "in", room: s.data() as Room }),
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

  return state;
}
