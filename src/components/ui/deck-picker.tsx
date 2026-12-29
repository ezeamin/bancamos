"use client";
import { motion } from "motion/react";
import { DECKS } from "@/domain/decks";
import { Pinta, inkStyle } from "./naipe";

/** The decks as cards on the table: the ones in play are face up, the rest are only an outline. */
export function DeckPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="decks">
      {DECKS.map((d, i) => {
        const on = value.includes(d.id);
        return (
          <motion.button
            key={d.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            className={`deck ${on ? "on" : ""}`}
            style={inkStyle(d.id)}
            initial={false}
            animate={{ rotate: on ? [-1.6, 1.3, 1.1, -1.4][i % 4] : 0, scale: on ? 1 : 0.96 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 16 }}
            onClick={() => onChange(on ? value.filter((x) => x !== d.id) : [...value, d.id])}
          >
            <Pinta cuts={d.cuts} />
            <b>{d.name}</b>
            <small>{d.about}</small>
            <motion.i
              className="deck-check"
              aria-hidden
              initial={false}
              animate={{ scale: on ? 1 : 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 16 }}
            >
              ✓
            </motion.i>
          </motion.button>
        );
      })}
    </div>
  );
}
