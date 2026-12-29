"use client";
import { GlassCard } from "@/components/liquid-glass/glass-card";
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
    <GlassCard
      tint={0.12}
      blur={4}
      optics={{ tintColor: "#ffffff", borderColor: "#ffffff", borderAlpha: 0.5 }}
      className={`vote-bar rounded-full ${disabled ? "closed" : ""}`}
    >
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
    </GlassCard>
  );
}
