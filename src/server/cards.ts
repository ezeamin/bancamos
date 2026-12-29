import "server-only";
import type { Card } from "@/domain/types";
import { debugOn, testCards } from "./debug";
import { db } from "./firebase";

const CACHE_MS = 10 * 60_000;
let cache: { at: number; cards: Map<string, Card> } | null = null;

/** Every card in Firestore, kept in memory so a room does not re-read the decks. */
export async function allCards(): Promise<Map<string, Card>> {
  if (debugOn()) return testCards();
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.cards;
  const snap = await db.collection("decks").get();
  const cards = new Map<string, Card>();
  for (const doc of snap.docs) {
    (doc.get("cards") as string[]).forEach((text, i) => {
      const id = `${doc.id}:${i}`;
      cards.set(id, { id, deckId: doc.id, text });
    });
  }
  if (!cards.size) throw new Error("No cards in Firestore: run `pnpm seed`.");
  cache = { at: Date.now(), cards };
  return cards;
}

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A shuffled pile that takes turns between decks, so ten cards show a bit of each. */
export function buildPile(cards: Iterable<Card>, deckIds: string[], exclude = new Set<string>()) {
  const byDeck = new Map(deckIds.map((id) => [id, [] as string[]]));
  for (const c of cards) if (!exclude.has(c.id)) byDeck.get(c.deckId)?.push(c.id);
  const piles = [...byDeck.values()].map(shuffle);
  const out: string[] = [];
  while (piles.some((p) => p.length)) {
    for (const pile of shuffle(piles)) {
      const id = pile.pop();
      if (id) out.push(id);
    }
  }
  return out;
}
