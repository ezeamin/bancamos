"use client";
import { AnimatePresence, animate, motion, useAnimate } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { serverNow } from "@/client/api";
import { useMyPhrases } from "@/client/phrases";
import { celebrate, drizzle } from "@/client/fx";
import { buzz, sound } from "@/client/sound";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Thumb } from "@/components/ui/thumb";
import { OWN_DECK } from "@/domain/decks";
import { CLAIM_AFTER_MS, ROUNDS } from "@/domain/rules";
import { tally, verdictFor, type Tally, type Verdict } from "@/domain/results";
import type { Table } from "./room";
import { TopBar } from "./top-bar";

const VERDICT: Record<Verdict, { title: string; sub: (t: Tally) => string; mood: string }> = {
  unanimous: { title: "¡Mesa unánime!", sub: () => "Acá no hay nada que discutir", mood: "win" },
  majority: { title: "¡Con la mayoría!", sub: () => "La mesa piensa como vos", mood: "win" },
  minority: { title: "A contramano", sub: () => "La mayoría votó lo contrario", mood: "lose" },
  alone: {
    title: "¡Vos contra todos!",
    sub: () => "Nadie más votó eso. A defenderlo",
    mood: "lose",
  },
  tie: { title: "¡Empate!", sub: () => "Mesa partida al medio", mood: "tie" },
  absent: { title: "No llegaste", sub: () => "Esta la mirás de afuera", mood: "tie" },
  empty: { title: "Se durmieron", sub: () => "No votó nadie", mood: "tie" },
};

// slam: the halves crash. pull: they wrestle. settle: the real result. verdict: how you did.
const STEPS = ["slam", "pull", "settle", "verdict", "done"] as const;
const AT = [0, 620, 1750, 2650, 4900];

function useSteps(startedAt: number) {
  // Someone who reloads later goes straight to the result.
  const [step, setStep] = useState(() => (serverNow() - startedAt > 7000 ? 4 : 0));
  const skipped = useRef(step === 4);
  useEffect(() => {
    if (skipped.current) return;
    const timers = AT.map((ms, i) => setTimeout(() => setStep(i), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  return { step, name: STEPS[step]!, skipped };
}

function Percent({ value, run }: { value: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!run) return;
    const count = animate(0, value, {
      duration: 0.75,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${Math.round(v)}%`;
      },
    });
    return () => count.stop();
  }, [value, run]);
  return (
    <motion.span
      ref={ref}
      className="pct wide"
      aria-label={`${value}%`}
      animate={run ? { scale: [0.5, 1.18, 1] } : { scale: 0.5, opacity: 0.001 }}
      transition={{ duration: 0.75, times: [0, 0.7, 1] }}
    >
      {run ? "0%" : ""}
    </motion.span>
  );
}

/** For a card written at the table: who did it? Only the author's phone gets the button. */
function Author({ table, shown }: { table: Table; shown: boolean }) {
  const { room, uid, who, send } = table;
  const [mine] = useMyPhrases(room.code);
  const [busy, setBusy] = useState(false);
  const { card, author } = room.history.at(-1)!;
  const player = author ? who(author) : undefined;
  useEffect(() => {
    if (author) sound.someone();
  }, [author]);
  return (
    <div className="author" role="status">
      {!shown ? null : player ? (
        <motion.p
          key="known"
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 460, damping: 14 }}
        >
          <Avatar player={player} />
          {author === uid ? "La escribiste vos" : `La escribió ${player.name}`}
        </motion.p>
      ) : (
        <p>
          ¿Quién la escribió?
          {mine.includes(card.text) && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                if (!(await send({ type: "confess", seq: room.seq }))) setBusy(false);
              }}
            >
              Fui yo
            </button>
          )}
        </p>
      )}
    </div>
  );
}

export function Reveal({ table }: { table: Table }) {
  const { room, uid, who, isHost, seated, send } = table;
  const last = room.history.at(-1)!;
  const t = tally(last.votes);
  const verdict = verdictFor(uid, last.votes);
  const v = VERDICT[verdict];
  const mine = last.votes[uid];
  const { step, name, skipped } = useSteps(room.updatedAt);
  const [busy, setBusy] = useState(false);
  const [scope, shake] = useAnimate<HTMLDivElement>();
  const [stale, setStale] = useState(false);
  // The names keep clear of the card between the halves, however long its text is.
  const [gap, setGap] = useState(46);
  const measure = useCallback((el: HTMLElement | null) => {
    if (el) setGap(Math.round(el.offsetHeight / 2) + 20);
  }, []);

  // Where the two colours meet, as % of the height taken by "banca".
  const seam =
    t.total === 0
      ? 50
      : t.unanimous
        ? t.yes.length
          ? 100
          : 0
        : Math.min(63, Math.max(37, t.yesPct));
  const top = name === "slam" ? 50 : name === "pull" ? [50, 57, 44, 60, 41, 55, 50] : seam;

  useEffect(() => {
    if (skipped.current) return;
    if (name === "slam") {
      const crash = setTimeout(() => {
        sound.slam();
        buzz(60);
        void shake(
          scope.current,
          { x: [0, -13, 12, -8, 6, 0], y: [0, 7, -6, 3, 0] },
          { duration: 0.4 },
        );
      }, 260);
      return () => clearTimeout(crash);
    }
    if (name === "pull") sound.drum();
    if (name === "settle") {
      sound.slam();
      buzz(35);
    }
    if (name === "verdict") {
      if (v.mood === "win") {
        celebrate(mine ?? true, verdict === "unanimous");
        sound.win();
        buzz([30, 50, 30, 50, 70]);
      } else if (v.mood === "lose") {
        drizzle();
        sound.lose();
        buzz([110, 60, 110]);
        void shake(scope.current, { rotate: [0, -1.6, 1.5, -1, 0.6, 0] }, { duration: 0.5 });
      } else sound.tie();
    }
  }, [name, v.mood, verdict, mine, scope, shake, skipped]);

  // If the host vanished, anybody can take over.
  useEffect(() => {
    const check = () => setStale(serverNow() - room.updatedAt > CLAIM_AFTER_MS);
    check();
    const timer = setInterval(check, 5000);
    return () => clearInterval(timer);
  }, [room.updatedAt]);

  const shown = step >= 2;
  const lastRound = room.round >= ROUNDS;
  const late = seated.filter((p) => !(p.uid in last.votes) && p.votedSeq !== room.seq);

  const side = (yes: boolean) => {
    const uids = yes ? t.yes : t.no;
    const winner = t.winner === (yes ? "banco" : "nobanco");
    return (
      <motion.section
        className={`half ${yes ? "yes" : "no"} ${uids.length > 8 ? "crowd" : ""}`}
        aria-label={yes ? "Banca" : "No banca"}
        initial={{ y: yes ? "-105%" : "105%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.28, ease: "easeIn" }}
      >
        <div className="half-in">
          <div className={`score ${winner ? "winner" : ""}`}>
            <Percent value={yes ? t.yesPct : t.noPct} run={shown} />
            <span className="score-label">
              <motion.span
                animate={
                  shown && winner
                    ? { rotate: [0, -18, 14, -8, 0], scale: [1, 1.4, 1.2, 1.3, 1.2] }
                    : {}
                }
                transition={{ duration: 0.7, delay: 0.5 }}
              >
                <Thumb down={!yes} />
              </motion.span>
              {yes ? "Banca" : "No banca"}
            </span>
          </div>
          <ul className="chips">
            {shown &&
              uids.map((id, i) => {
                const p = who(id);
                if (!p) return null;
                const me = id === uid;
                return (
                  <motion.li
                    key={id}
                    className={me ? "chip me" : "chip"}
                    initial={{ scale: 0, y: 26 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 480,
                      damping: 15,
                      delay: 0.12 + i * 0.06,
                    }}
                  >
                    <Avatar player={p} />
                    {me ? "Vos" : p.name}
                  </motion.li>
                );
              })}
          </ul>
        </div>
      </motion.section>
    );
  };

  return (
    <main className="screen reveal">
      <TopBar table={table} />
      <div className="arena" ref={scope} style={{ "--gap": `${gap}px` } as React.CSSProperties}>
        <motion.div
          className="halves"
          initial={{ "--seam": "50%" } as never}
          animate={{ "--seam": Array.isArray(top) ? top.map((x) => `${x}%`) : `${top}%` } as never}
          transition={
            name === "pull"
              ? { duration: 1.1, ease: "easeInOut" }
              : { type: "spring", stiffness: 210, damping: 13 }
          }
        >
          {side(true)}
          {side(false)}
          <motion.p
            ref={measure}
            className="phrase"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 16, delay: 0.24 }}
          >
            {last.card.text}
          </motion.p>
        </motion.div>
      </div>

      <AnimatePresence>
        {name === "verdict" && (
          <motion.div
            className="verdict-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
          >
            <motion.div
              className={`verdict ${v.mood}`}
              role="status"
              initial={{ scale: 0, rotate: v.mood === "lose" ? 16 : -16 }}
              animate={{ scale: 1, rotate: v.mood === "lose" ? 4 : -4 }}
              exit={{ scale: 0.3, y: 260, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 14 }}
            >
              <b className="wide">{v.title}</b>
              <span>{v.sub(t)}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {last.card.deckId === OWN_DECK.id && <Author table={table} shown={step >= 3} />}
      <div className="reveal-foot">
        <div className={`recap ${v.mood}`}>
          <b>{step >= 3 ? v.title : "¿Quién banca?"}</b>
          {step >= 2 && late.length > 0 && (
            <small>
              {late.length === 1 && late[0]!.uid !== uid
                ? `${late[0]!.name} no llegó a votar`
                : `${late.length} no ${late.length === 1 ? "llegó" : "llegaron"} a votar`}
            </small>
          )}
        </div>
        {isHost ? (
          <Button
            busy={busy}
            disabled={step < 3}
            onClick={async () => {
              setBusy(true);
              await send({ type: "next", seq: room.seq });
              setBusy(false);
            }}
          >
            {lastRound ? "Ver resultados" : "Siguiente carta"}
          </Button>
        ) : stale ? (
          <Button onClick={() => send({ type: "claim" })}>Tomar la posta</Button>
        ) : (
          <p className="waiting">Esperando anfitrión…</p>
        )}
      </div>
    </main>
  );
}
