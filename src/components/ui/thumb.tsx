export const THUMB_PATH =
  "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H7V10l5-8a3.13 3.13 0 0 1 3 3.88Z M2 11h3v11H2z";

export function Thumb({ down = false, className = "" }: { down?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`thumb ${className}`}>
      {/* turned with an attribute, not CSS: the glass lens redraws the bare SVG */}
      <path d={THUMB_PATH} fill="currentColor" transform={down ? "rotate(180 12 12)" : undefined} />
    </svg>
  );
}
