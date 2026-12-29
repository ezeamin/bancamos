"use client";
import type { ReactNode } from "react";
import { ROUNDS } from "@/domain/rules";
import type { Table } from "./room";

export function TopBar({ table, right }: { table: Table; right?: ReactNode }) {
  const { room, openMenu } = table;
  return (
    <header className="top">
      <button
        type="button"
        className="pill"
        onClick={openMenu}
        aria-label="Abrir el menú de la sala"
      >
        {room.code}
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M3 5h10M3 11h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {room.phase !== "lobby" && room.phase !== "summary" && (
        <span className="count">
          Carta {room.round} de {ROUNDS}
        </span>
      )}
      <span className="top-right">{right}</span>
    </header>
  );
}
