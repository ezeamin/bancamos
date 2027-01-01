"use client";
import type { ReactNode } from "react";
import { ROUNDS } from "@/domain/rules";
import type { Table } from "./room";

/** Eight rounded teeth around a circle. */
const GEAR = (() => {
  const at = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`;
  };
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  const points = teeth.flatMap((d) => [
    at(7.2, d - 15),
    at(9.8, d - 9),
    at(9.8, d + 9),
    at(7.2, d + 15),
  ]);
  return `M${points.join("L")}Z`;
})();

export function TopBar({ table, right }: { table: Table; right?: ReactNode }) {
  const { room, openMenu } = table;
  return (
    <header className="top">
      <button
        type="button"
        className="gear"
        onClick={openMenu}
        aria-label="Abrir el menú de la sala"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={GEAR} />
          <circle cx="12" cy="12" r="3.1" />
        </svg>
      </button>
      {room.phase !== "lobby" && room.phase !== "summary" && (
        <span className="count">
          Carta {room.round} de {ROUNDS}
        </span>
      )}
      {room.phase === "summary" && room.mode !== "solo" && (
        <span className="count">Coincidiste con la mesa</span>
      )}
      <span className="top-right">{right}</span>
    </header>
  );
}
