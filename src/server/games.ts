import "server-only";
import { FieldValue, Timestamp, type Transaction } from "firebase-admin/firestore";
import type { Player, Room } from "@/domain/types";
import { debugOn } from "./debug";
import { db } from "./firebase";

/**
 * Private log of games: when, how many cards, who hosted and who played. It holds personal data
 * (names and the host's IP address), so only the server and the project's owner can read it.
 * Votes and written cards never go in here.
 */
const games = db.collection("games");

/** Opens the entry of a game and returns its id. Test games are not logged. */
export function logStart(tx: Transaction, room: Room, seated: Player[], ip: string): string {
  if (debugOn()) return "";
  const entry = games.doc();
  const now = Timestamp.now();
  tx.create(entry, {
    startedAt: now,
    endedAt: now,
    finished: false,
    rounds: 1,
    mode: room.mode ?? "classic",
    deckIds: room.deckIds,
    host: { name: seated.find((p) => p.uid === room.hostUid)?.name ?? "", ip },
    players: seated.map((p) => p.name),
  });
  return entry.id;
}

/**
 * `endedAt` moves with every card, so a table that just closes the app still has an end: the last
 * time it played. `set` with merge, because the owner may have deleted the entry meanwhile.
 */
export function logProgress(
  tx: Transaction,
  id: string,
  change: { rounds?: number; finished?: true },
) {
  if (id) tx.set(games.doc(id), { endedAt: Timestamp.now(), ...change }, { merge: true });
}

/** Someone who came in with the game already going. */
export function logJoin(tx: Transaction, id: string, name: string) {
  if (id) tx.set(games.doc(id), { players: FieldValue.arrayUnion(name) }, { merge: true });
}
