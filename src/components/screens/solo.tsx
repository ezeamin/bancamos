"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sound, unlockSound } from "@/client/sound";
import { Button } from "@/components/ui/button";
import { Dealt } from "@/components/ui/dealt";
import { Naipe } from "@/components/ui/naipe";
import { ROUNDS } from "@/domain/rules";
import type { Table } from "./room";
import { TopBar } from "./top-bar";

/** A game for one: card after card, with no clock, no votes and no results. */
export function Solo({ table }: { table: Table }) {
  const { room, send } = table;
  const [busy, setBusy] = useState(false);
  const playing = room.phase === "voting";

  useEffect(() => {
    if (playing) sound.deal();
  }, [playing, room.seq]);

  const deal = async (type: "start" | "next") => {
    unlockSound();
    setBusy(true);
    await send({ type, seq: room.seq });
    setBusy(false);
  };

  if (!playing) {
    const over = room.phase === "summary";
    return (
      <main className="screen">
        <TopBar table={table} />
        <div className="col middle grow">
          <h1 className="wide">{over ? "Se terminó la ronda" : "¿Arrancamos?"}</h1>
          <p className="lead">
            {over ? `Pasaron las ${ROUNDS} cartas. ¿Va otra?` : "Las cartas ya están mezcladas."}
          </p>
        </div>
        <div className="dock">
          <Button busy={busy} onClick={() => deal("start")}>
            {over ? "Jugar otra ronda" : "Empezar"}
          </Button>
          <Link href="/" className="link center-text">
            Ir al inicio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="screen">
      <TopBar table={table} />
      <Dealt seq={room.seq}>
        <Naipe deckId={room.card!.deckId} text={room.card!.text} />
      </Dealt>
      <div className="dock">
        <Button busy={busy} onClick={() => deal("next")}>
          {room.round >= ROUNDS ? "Terminar la ronda" : "Siguiente carta"}
        </Button>
      </div>
    </main>
  );
}
