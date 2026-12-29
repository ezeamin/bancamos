"use client";
import { GlassLens } from "@/components/liquid-glass/glass-lens";
import { Thumb } from "./thumb";

/** The glass lens slides to the side you pick. */
export function VoteBar({
  value,
  disabled,
  onChange,
}: {
  value: boolean | null;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    // No backdrop blur here: Safari kept showing the previous screen through it.
    <div className={`vote-bar ${disabled ? "closed" : ""}`}>
      <div role="radiogroup" aria-label="Tu voto" className="vote-track relative isolate">
        <GlassLens value={value === null ? null : String(value)} orientation="horizontal" />
        {[false, true].map((side) => {
          const on = value === side;
          return (
            <button
              key={String(side)}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => onChange(side)}
              className={`vote ${side ? "yes" : "no"} ${on ? "on" : ""}`}
            >
              {on && <span aria-hidden data-glass-highlight="" className="vote-light" />}
              <span className="vote-label">
                <Thumb down={!side} />
                {side ? "Banco" : "No banco"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
