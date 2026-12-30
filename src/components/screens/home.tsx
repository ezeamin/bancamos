"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ActionError, act, newKey } from "@/client/api";
import type { WebConfig } from "@/client/firebase";
import type { Seed } from "@/client/use-room";
import { useStored } from "@/client/storage";
import { AccessGate } from "@/components/ui/access-gate";
import { Button } from "@/components/ui/button";
import { DeckPicker } from "@/components/ui/deck-picker";
import { ModePicker } from "@/components/ui/mode-picker";
import { Naipe } from "@/components/ui/naipe";
import { Sheet } from "@/components/ui/sheet";
import { ACCESS_TTL_MS, CODE_LENGTH, NAME_MAX, cleanName, normalizeCode } from "@/domain/rules";
import type { Mode } from "@/domain/types";
import { RoomScreen } from "./room";

type Step = "home" | "decks" | "code";
const step = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
  transition: { type: "spring", stiffness: 380, damping: 34 },
} as const;

export function Home({ config }: { config: WebConfig }) {
  const path = usePathname();
  const [entered, setEntered] = useState<Seed | null>(null);
  const [stored, remember] = useStored("bancamos:name");
  const [typed, setTyped] = useState<string | null>(null);
  const name = typed ?? stored;
  const [at, setAt] = useState<Step>("home");
  const [decks, setDecks] = useState(["la-banda", "polemica", "y-si", "muy-argento"]);
  const [mode, setMode] = useState<Mode>("classic");
  const [asking, setAsking] = useState(false);
  // only saves asking: the server has the last word when the room is created
  const [allowedUntil, setAllowedUntil] = useStored("bancamos:access");
  const [choosing, setChoosing] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const go = (next: Step) => {
    if (next !== "home" && !cleanName(name)) return setError("Escribí tu nombre para jugar.");
    setError("");
    if (next !== "home") remember(cleanName(name));
    setAt(next);
  };

  const startRoom = () => {
    if (!cleanName(name)) return setError("Escribí tu nombre para jugar.");
    setError("");
    if (Number(allowedUntil) > Date.now()) setChoosing(true);
    else setAsking(true);
  };

  const enter = async (action: Parameters<typeof act>[1]) => {
    setBusy(true);
    setError("");
    try {
      const { uid, room, players } = await act(config, action);
      if (!room || !players) throw new Error("No pudimos abrir la sala. Probá de nuevo.");
      // The answer already has the table: show it here instead of asking for another page.
      setEntered({ uid, room, players });
      setAt("home");
      setCode("");
      window.history.pushState(null, "", `/sala/${room.code}`);
    } catch (e) {
      setError((e as Error).message);
      if (e instanceof ActionError && e.code === "need-code") {
        setAllowedUntil("");
        setAsking(true);
      }
    }
    setBusy(false);
  };

  if (entered && path === `/sala/${entered.room.code}`) {
    return <RoomScreen config={config} code={entered.room.code} seed={entered} />;
  }

  return (
    <main className="screen">
      <AnimatePresence mode="wait" initial={false}>
        {at === "home" && (
          <motion.div key="home" className="col grow" {...step}>
            <h1 className="wide hero">
              ¿Bancás
              <br />o no
              <br />
              bancás?
            </h1>
            <p className="lead">
              Sale una frase. Todos votan desde su celular. Después, a defender lo que votaste.
            </p>
            <div className="fan" aria-hidden>
              {(["polemica", "muy-argento", "la-banda"] as const).map((id, i) => (
                <motion.div
                  key={id}
                  className="fan-card"
                  initial={{ y: 260, rotate: 0, x: 0 }}
                  animate={{ y: [6, 6, 0][i], rotate: [-13, 14, 2][i], x: [-66, 66, 0][i] }}
                  transition={{ type: "spring", stiffness: 190, damping: 17, delay: 0.12 * i }}
                >
                  <Naipe
                    deckId={id}
                    className="small"
                    text={i === 2 ? "Irte de un cumpleaños sin saludar a nadie." : undefined}
                  />
                </motion.div>
              ))}
            </div>
            <form
              className="dock"
              onSubmit={(e) => {
                e.preventDefault();
                startRoom();
              }}
            >
              <label className="field">
                <span>Tu nombre</span>
                <input
                  value={name}
                  maxLength={NAME_MAX}
                  autoComplete="given-name"
                  enterKeyHint="done"
                  placeholder="Escribilo acá"
                  onChange={(e) => {
                    setTyped(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <div className="pair">
                <Button tone="white" onClick={() => go("code")}>
                  Unirme
                </Button>
                <Button onClick={startRoom}>Crear sala</Button>
              </div>
              <p className="fine" role="status">
                {error}
              </p>
            </form>
          </motion.div>
        )}

        {at === "decks" && (
          <motion.div key="decks" className="col grow" {...step}>
            <button type="button" className="back" onClick={() => go("home")}>
              Volver
            </button>
            <h2 className="wide">Armá la sala</h2>
            <p className="lead tight">
              {mode === "custom"
                ? "Elegí con qué completar si faltan frases."
                : "Elegí las categorías. Se mezclan."}
            </p>
            <DeckPicker value={decks} onChange={setDecks} />
            <div className="dock">
              <Button
                busy={busy}
                disabled={!decks.length}
                onClick={() => enter({ type: "create", name, decks, mode, key: newKey() })}
              >
                {busy
                  ? "Creando…"
                  : decks.length > 1
                    ? `Crear sala con ${decks.length} categorías`
                    : "Crear sala"}
              </Button>
              <p className="fine" role="status">
                {error || "Cada partida son 10 cartas."}
              </p>
            </div>
          </motion.div>
        )}

        {at === "code" && (
          <motion.form
            key="code"
            className="col grow"
            {...step}
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === CODE_LENGTH) void enter({ type: "join", code, name });
            }}
          >
            <button type="button" className="back" onClick={() => go("home")}>
              Volver
            </button>
            <h2 className="wide">¿Cuál es el código?</h2>
            <p className="lead tight">Son las cuatro letras que ve quien creó la sala.</p>
            <input
              className="code-input wide"
              aria-label="Código de la sala"
              value={code}
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="····"
              onChange={(e) => {
                setCode(normalizeCode(e.target.value));
                setError("");
              }}
            />
            <p className="fine" role="status">
              {error}
            </p>
            <div className="dock">
              <Button busy={busy} disabled={code.length !== CODE_LENGTH} type="submit">
                {busy ? "Entrando…" : "Entrar"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <Sheet open={asking} onClose={() => setAsking(false)} title="Código de acceso" tall>
        <AccessGate
          onTry={async (typedPin) => {
            try {
              await act(config, { type: "access", pin: typedPin });
            } catch (e) {
              return (e as Error).message;
            }
            setAllowedUntil(String(Date.now() + ACCESS_TTL_MS));
            setError("");
            setAsking(false);
            // asked again at the last step: the mode and the categories are already chosen
            if (at === "home") setChoosing(true);
            return "";
          }}
        />
      </Sheet>
      <Sheet open={choosing} onClose={() => setChoosing(false)} title="¿Cómo juegan?">
        <ModePicker
          onPick={(picked) => {
            setMode(picked);
            setChoosing(false);
            go("decks");
          }}
        />
      </Sheet>
    </main>
  );
}
