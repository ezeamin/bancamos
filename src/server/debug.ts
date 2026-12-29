import "server-only";
import { DECKS } from "@/domain/decks";
import type { Card } from "@/domain/types";

/**
 * Test mode (DEBUG_GAME=true): every room gets simulated players and made-up cards, so one phone
 * is enough to try the game without spoiling the real ones.
 */
export const debugOn = () => process.env.DEBUG_GAME === "true";

export const BOT_NAMES = ["Juli bot", "Tomi bot", "Sofi bot", "Fede bot", "Mica bot"];

/** Different lengths on purpose: the card changes its type size with them. */
const TEXTS = [
  "Frase de prueba.",
  "Esta frase es de mentira.",
  "Una frase de prueba un poco más larga que la anterior.",
  "Las frases de verdad aparecen cuando se apaga el modo de prueba.",
  "Esta frase de prueba es larga a propósito, para ver cómo entra en la carta un texto que ocupa varias líneas.",
];

const TEST_PREFIX = "test:";
export const isTestCard = (card: Card) => card.id.startsWith(TEST_PREFIX);

export const testCards = () =>
  new Map<string, Card>(
    DECKS.flatMap((d) =>
      Array.from({ length: 25 }, (_, i) => {
        const id = `${TEST_PREFIX}${d.id}:${i}`;
        const text = `${TEXTS[i % TEXTS.length]} (${i + 1})`;
        return [id, { id, deckId: d.id, text }] as const;
      }),
    ),
  );

/** How likely a bot is to bank a card. Takes turns so every kind of result shows up. */
export const botLean = (seq: number) => [0.5, 0.85, 1, 0.5, 0.15, 0][seq % 6]!;
