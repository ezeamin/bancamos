"use client";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { encode } from "uqr";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DeckPicker } from "@/components/ui/deck-picker";
import { inkStyle } from "@/components/ui/naipe";
import { Sheet } from "@/components/ui/sheet";
import { deckOf } from "@/domain/decks";
import type { Table } from "./room";
import { TopBar } from "./top-bar";

function Qr({ text }: { text: string }) {
  const { data, size } = useMemo(() => encode(text, { border: 0, ecc: "M" }), [text]);
  const path = data
    .flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="qr"
      role="img"
      aria-label="QR para entrar a la sala"
    >
      <path d={path} fill="#0A2A21" shapeRendering="crispEdges" />
    </svg>
  );
}

export function Lobby({ table }: { table: Table }) {
  const { room, seated, isHost, host, send } = table;
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<string[] | null>(null);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/sala/${room.code}`;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Bancamos", text: "Sumate a la mesa:", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // closed the share sheet: nothing to do
    }
  };

  return (
    <main className="screen">
      <TopBar table={table} />
      <div className="col scroll grow">
        <p className="lead tight center-text">Entren con este código</p>
        <h1 className="wide code">{room.code}</h1>
        <div className="qr-card">{url && <Qr text={url} />}</div>
        <Button tone="ghost" className="share" onClick={share}>
          {copied ? "Link copiado" : "Compartir link"}
        </Button>

        <ul className="people" aria-label="Jugadores">
          <AnimatePresence>
            {seated.map((p) => (
              <motion.li
                key={p.uid}
                layout
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 15 }}
              >
                <Avatar player={p} className="big" />
                <span>{p.uid === table.uid ? "Vos" : p.name}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <section className="in-play" aria-labelledby="in-play">
          <header>
            <h2 id="in-play">Categorías</h2>
            {isHost && (
              <button type="button" className="link" onClick={() => setEditing(room.deckIds)}>
                Cambiar
              </button>
            )}
          </header>
          <ul>
            {room.deckIds.map((id) => (
              <li key={id} style={inkStyle(id)}>
                {deckOf(id).name}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="dock">
        {isHost ? (
          <Button
            busy={busy}
            disabled={seated.length < 2}
            onClick={async () => {
              setBusy(true);
              await send({ type: "start", seq: room.seq });
              setBusy(false);
            }}
          >
            {seated.length < 2
              ? "Falta al menos una persona"
              : `Empezar con ${seated.length} jugadores`}
          </Button>
        ) : (
          <p className="waiting">Esperando que {host?.name ?? "el anfitrión"} arranque</p>
        )}
      </div>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Categorías">
        <DeckPicker value={editing ?? []} onChange={setEditing} />
        <Button
          disabled={!editing?.length}
          onClick={async () => {
            const decks = editing!;
            setEditing(null);
            await send({ type: "decks", decks });
          }}
        >
          Usar estas categorías
        </Button>
      </Sheet>
    </main>
  );
}
