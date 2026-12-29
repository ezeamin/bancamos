// Copies content/cartas.json into Firestore. Idempotent: run by every deploy.
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { DECK_IDS } from "../src/domain/decks";

type Deck = { id: string; nombre: string; descripcion: string; cartas: string[] };

async function main() {
  const decks = JSON.parse(readFileSync("content/cartas.json", "utf8")) as Deck[];
  const ids = decks.map((d) => d.id).sort();
  if (ids.join() !== [...DECK_IDS].sort().join()) {
    throw new Error("content/cartas.json and src/domain/decks.ts list different decks");
  }
  const all = decks.flatMap((d) => d.cartas);
  if (new Set(all).size !== all.length) throw new Error("There are repeated cards");

  const db = getFirestore(
    initializeApp({ projectId: process.env.GCP_PROJECT_ID ?? "demo-bancamos" }),
  );
  const batch = db.batch();
  for (const d of decks) {
    batch.set(db.collection("decks").doc(d.id), {
      name: d.nombre,
      about: d.descripcion,
      cards: d.cartas,
    });
  }
  await batch.commit();
  console.log(`Seeded ${all.length} cards in ${decks.length} decks`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
