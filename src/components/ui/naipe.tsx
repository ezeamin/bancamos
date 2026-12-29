import type { CSSProperties, ReactNode } from "react";
import { deckOf } from "@/domain/decks";

/** The frame of a Spanish playing card; its breaks tell the deck. */
export function Pinta({ cuts }: { cuts: number }) {
  const gaps = Array.from({ length: cuts }, (_, i) => {
    const offset = (i - (cuts - 1) / 2) * 2;
    return <i key={i} style={{ left: `calc(50% + ${offset} * var(--cut) - var(--cut) / 2)` }} />;
  });
  return (
    <span className="pinta" aria-hidden>
      <b>{gaps}</b>
      <b>{gaps}</b>
    </span>
  );
}

export const inkStyle = (deckId: string) => ({ "--ink": deckOf(deckId).ink }) as CSSProperties;

export function Naipe({
  deckId,
  text,
  className = "",
  children,
}: {
  deckId: string;
  text?: string;
  className?: string;
  children?: ReactNode;
}) {
  const deck = deckOf(deckId);
  return (
    <div className={`naipe ${className}`} style={inkStyle(deckId)}>
      <Pinta cuts={deck.cuts} />
      <span className="naipe-deck">{deck.name}</span>
      {text && (
        <p
          className={text.length > 95 ? "xl" : text.length > 62 ? "l" : text.length > 38 ? "m" : ""}
        >
          {text}
        </p>
      )}
      {children}
    </div>
  );
}

export function MiniNaipe({ deckId }: { deckId: string }) {
  const { cuts } = deckOf(deckId);
  const cut = Math.min(3, 26 / (2 * cuts)); // many breaks have to fit in a tiny frame
  return (
    <span
      className="mini"
      style={{ ...inkStyle(deckId), "--cut": `${cut}px` } as CSSProperties}
      aria-hidden
    >
      <Pinta cuts={cuts} />
    </span>
  );
}
