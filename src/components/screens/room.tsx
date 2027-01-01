"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActionError } from "@/client/api";
import type { WebConfig } from "@/client/firebase";
import { useStored } from "@/client/storage";
import { useRoom, type Seed } from "@/client/use-room";
import { useWakeLock } from "@/client/use-wake-lock";
import { Button } from "@/components/ui/button";
import type { Action } from "@/domain/actions";
import { NAME_MAX, cleanName } from "@/domain/rules";
import type { Player, Room } from "@/domain/types";
import { Lobby } from "./lobby";
import { Menu } from "./menu";
import { Reveal } from "./reveal";
import { Solo } from "./solo";
import { Summary } from "./summary";
import { Voting } from "./voting";

type Verb = Action extends infer A ? (A extends { code: string } ? Omit<A, "code"> : never) : never;

export type Table = {
  room: Room;
  uid: string;
  isHost: boolean;
  host: Player | undefined;
  /** Who is sitting now. */
  seated: Player[];
  /** Finds anyone who played, even if they left. */
  who: (uid: string) => Player | undefined;
  myVote: boolean | null;
  /** Runs an action and shows its error, if any. Resolves to whether it worked. */
  send: (action: Verb) => Promise<boolean>;
  openMenu: () => void;
};

type Ask = ReturnType<typeof useRoom>["ask"];

/** `seed` is the table as it came when creating or joining: it shows at once, without loading. */
export function RoomScreen({
  config,
  code,
  seed,
}: {
  config: WebConfig;
  code: string;
  seed?: Seed;
}) {
  const { seat, uid, room, players, myVote, ask } = useRoom(config, code, seed);
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState(false);
  useWakeLock(seat === "in");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const send = useCallback(
    async (action: Verb) => {
      try {
        await ask({ ...action, code } as Action);
        return true;
      } catch (e) {
        // a phone that asks late lost nothing: the table already moved on
        if (!(e instanceof ActionError && e.code === "late")) setToast((e as Error).message);
        return false;
      }
    },
    [code, ask],
  );

  const table = useMemo<Table | null>(() => {
    if (!room) return null;
    return {
      room,
      uid,
      isHost: room.hostUid === uid,
      host: players.find((p) => p.uid === room.hostUid),
      seated: players.filter((p) => p.status === "in"),
      who: (id) => players.find((p) => p.uid === id),
      myVote: myVote && myVote.seq === room.seq ? myVote.value : null,
      send,
      openMenu: () => setMenu(true),
    };
  }, [room, uid, players, myVote, send]);

  if (seat === "out") return <Join ask={ask} code={code} />;
  if (seat === "ended")
    return (
      <Notice title="La sala terminó" text="Gracias por jugar. Podés armar otra cuando quieras." />
    );
  if (seat === "kicked")
    return <Notice title="Te sacaron de la sala" text="El anfitrión cerró tu lugar en la mesa." />;
  if (seat === "offline")
    return (
      <Notice
        title="No hay conexión"
        text="Revisá internet y volvé a cargar la página. Tu lugar sigue guardado."
        reload
      />
    );
  if (!table || !table.seated.length)
    return (
      <main className="screen center" aria-busy>
        <div className="dealing" aria-label="Entrando a la sala">
          <i />
          <i />
          <i />
        </div>
      </main>
    );

  const phase = table.room.phase;
  return (
    <>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={phase === "voting" ? "voting" : `${phase}-${table.room.seq}`}
          className="stage"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          {table.room.mode === "solo" ? (
            <Solo table={table} />
          ) : (
            <>
              {phase === "lobby" && <Lobby table={table} />}
              {phase === "voting" && <Voting table={table} />}
              {phase === "reveal" && <Reveal table={table} />}
              {phase === "summary" && <Summary table={table} />}
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <Menu table={table} open={menu} onClose={() => setMenu(false)} />
      <AnimatePresence>
        {toast && (
          <motion.p
            className="toast"
            role="alert"
            initial={{ y: -80 }}
            animate={{ y: 0 }}
            exit={{ y: -80 }}
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}

function Join({ ask, code }: { ask: Ask; code: string }) {
  const [stored, remember] = useStored("bancamos:name");
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = typed ?? stored;

  return (
    <main className="screen">
      <form
        className="col grow"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          if (!cleanName(name)) return setError("Escribí tu nombre para jugar.");
          setBusy(true);
          setError("");
          try {
            remember(cleanName(name));
            await ask({ type: "join", code, name }); // brings the table, which replaces this screen
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <p className="lead">Te invitaron a la sala</p>
        <h1 className="wide code">{code}</h1>
        <label className="field big">
          <span>Tu nombre</span>
          <input
            value={name}
            maxLength={NAME_MAX}
            autoComplete="given-name"
            enterKeyHint="go"
            placeholder="Escribilo acá"
            onChange={(e) => {
              setTyped(e.target.value);
              setError("");
            }}
          />
        </label>
        <p className="fine" role="status">
          {error}
        </p>
        <div className="dock">
          <Button type="submit" busy={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </Button>
          <Link href="/" className="link">
            Ir al inicio
          </Link>
        </div>
      </form>
    </main>
  );
}

function Notice({ title, text, reload }: { title: string; text: string; reload?: boolean }) {
  return (
    <main className="screen">
      <div className="col middle grow">
        <h1 className="wide">{title}</h1>
        <p className="lead">{text}</p>
      </div>
      <div className="dock">
        {reload ? (
          <Button onClick={() => window.location.reload()}>Volver a cargar</Button>
        ) : (
          <Link href="/" className="btn gold">
            Ir al inicio
          </Link>
        )}
      </div>
    </main>
  );
}
