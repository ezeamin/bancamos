"use client";
import { motion } from "motion/react";
import { DECKS } from "@/domain/decks";
import { MiniNaipe } from "./naipe";

export function DeckPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="decks">
      {DECKS.map((d) => {
        const on = value.includes(d.id);
        return (
          <button
            key={d.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            className={`deck-row ${on ? "on" : ""}`}
            onClick={() => onChange(on ? value.filter((x) => x !== d.id) : [...value, d.id])}
          >
            <motion.span
              animate={{ rotate: on ? -6 : 0, scale: on ? 1.08 : 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 14 }}
            >
              <MiniNaipe deckId={d.id} />
            </motion.span>
            <span className="deck-text">
              <b>{d.name}</b>
              <small>{d.about}</small>
            </span>
            <span className="check">
              <motion.i
                initial={false}
                animate={{ scale: on ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 600, damping: 16 }}
              >
                ✓
              </motion.i>
            </span>
          </button>
        );
      })}
    </div>
  );
}
