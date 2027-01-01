"use client";
import { motion } from "motion/react";
import { unlockSound } from "@/client/sound";
import { DECKS, OWN_DECK } from "@/domain/decks";
import type { Mode } from "@/domain/types";
import { Pinta, inkStyle } from "./naipe";

const MODES: { id: Mode; name: string; about: string; ink: string }[] = [
  {
    id: "classic",
    name: "Clásico",
    about: "Jugás con nuestras frases. Elegís las categorías y listo.",
    ink: DECKS[0]!.id,
  },
  {
    id: "custom",
    name: "Personalizado",
    about: "Cada uno escribe dos frases en secreto y la mesa las vota.",
    ink: OWN_DECK.id,
  },
  {
    id: "solo",
    name: "1 jugador",
    about: "Pasás las cartas a tu ritmo, sin tiempo ni votos.",
    ink: DECKS[2]!.id,
  },
];

export function ModePicker({ onPick }: { onPick: (mode: Mode) => void }) {
  return (
    <div className="modes">
      {MODES.map((m, i) => (
        <motion.button
          key={m.id}
          type="button"
          className="deck on mode"
          style={inkStyle(m.ink)}
          initial={{ rotate: i % 2 ? 5 : -5, scale: 0.9 }}
          animate={{ rotate: i % 2 ? 0.8 : -0.8, scale: 1 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 420, damping: 16 }}
          onClick={() => {
            unlockSound();
            onPick(m.id);
          }}
        >
          <Pinta cuts={i} />
          <b>{m.name}</b>
          <small>{m.about}</small>
        </motion.button>
      ))}
    </div>
  );
}
