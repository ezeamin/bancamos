import type { Player } from "@/domain/types";

const COLORS = [
  "#FFC72C",
  "#8FD3FF",
  "#FF9FB0",
  "#B9F0C9",
  "#FFD9A0",
  "#D5C7FF",
  "#9FE7E0",
  "#F7B7E2",
  "#E3F08A",
  "#FFB38A",
  "#A9C1FF",
  "#C8E6A0",
  "#F2C4C4",
  "#9ADBC0",
  "#E8C1FF",
  "#FFE9A8",
  "#B4E1F0",
  "#F5A6C8",
  "#CDD8E8",
  "#D9C7A5",
];

export function Avatar({ player, className = "" }: { player: Player; className?: string }) {
  return (
    <span
      className={`avatar ${className}`}
      style={{ background: COLORS[player.color % COLORS.length] }}
      aria-hidden
    >
      {[...player.name][0]?.toUpperCase()}
    </span>
  );
}
