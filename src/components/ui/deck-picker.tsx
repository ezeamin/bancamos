"use client";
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
            <MiniNaipe deckId={d.id} />
            <span className="deck-text">
              <b>{d.name}</b>
              <small>{d.about}</small>
            </span>
            <span className="check">
              <i>✓</i>
            </span>
          </button>
        );
      })}
    </div>
  );
}
