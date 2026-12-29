import "server-only";
import { createHash } from "node:crypto";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import type { Card } from "@/domain/types";
import { db } from "./firebase";

/** By text, not by position: editing the list of cards never mixes up two counts. */
export const statsRef = (text: string) =>
  db.collection("stats").doc(createHash("sha256").update(text).digest("hex").slice(0, 20));

/** Private running total per card. Only numbers: nothing about the room or who voted. */
export function countVotes(tx: Transaction, card: Card, votes: boolean[]) {
  if (!votes.length) return;
  const yes = votes.filter(Boolean).length;
  tx.set(
    statsRef(card.text),
    {
      deckId: card.deckId,
      text: card.text,
      banco: FieldValue.increment(yes),
      noBanco: FieldValue.increment(votes.length - yes),
      rounds: FieldValue.increment(1),
    },
    { merge: true },
  );
}
