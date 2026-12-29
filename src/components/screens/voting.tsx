"use client";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { serverNow } from "@/client/api";
import { voteBurst } from "@/client/fx";
import { buzz, sound, unlockSound } from "@/client/sound";
import { Avatar } from "@/components/ui/avatar";
import { Naipe } from "@/components/ui/naipe";
import { Thumb } from "@/components/ui/thumb";
import { VoteBar } from "@/components/ui/vote-bar";
import { GRACE_MS, VOTE_MS } from "@/domain/rules";
import type { Table } from "./room";
import { TopBar } from "./top-bar";

const HURRY = 3;

/** Whole seconds left, on the server's clock. Asks for the reveal when they run out. */
function useCountdown(table: Table) {
  const { room, isHost, send } = table;
  const read = () => Math.min(VOTE_MS / 1000, Math.ceil((room.deadline - serverNow()) / 1000));
  const [left, setLeft] = useState(read);

  useEffect(() => {
    // The host asks first and the rest a bit later, only if the table is still waiting.
    let askAt = room.deadline + GRACE_MS + (isHost ? 40 : 350 + Math.random() * 1200);
    const tick = () => {
      const now = serverNow();
      setLeft(Math.min(VOTE_MS / 1000, Math.ceil((room.deadline - now) / 1000)));
      if (now >= askAt) {
        askAt = now + 2500;
        void send({ type: "reveal", seq: room.seq });
      }
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [room.deadline, room.seq, isHost, send]);

  return Math.max(0, left);
}

/** Test mode: simulated players take their time, and once in a while one misses the clock. */
function useBots({ room, seated, isHost, send }: Table) {
  const bots = seated
    .filter((p) => p.bot)
    .map((p) => p.uid)
    .join();
  useEffect(() => {
    if (!isHost || !bots) return;
    const wait = Math.max(0, room.opensAt - serverNow());
    const timers = bots
      .split(",")
      .filter(() => Math.random() > 0.04)
      .map((uid) =>
        setTimeout(
          () => void send({ type: "bot", seq: room.seq, uid }),
          wait + 600 + Math.random() * 6000,
        ),
      );
    return () => timers.forEach(clearTimeout);
  }, [bots, isHost, room.seq, room.opensAt, send]);
}

function Clock({ left }: { left: number }) {
  const hurry = left <= HURRY && left > 0;
  return (
    <motion.div
      className={`clock ${left <= HURRY ? "hurry" : ""}`}
      role="timer"
      aria-label={`Quedan ${left} segundos`}
      animate={{ scale: left <= HURRY ? 1.45 : 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 12 }}
    >
      <svg viewBox="0 0 60 60" aria-hidden>
        <circle cx="30" cy="30" r="26" className="track" />
        <motion.circle
          cx="30"
          cy="30"
          r="26"
          className="fill"
          pathLength={1}
          strokeDasharray="1 1"
          initial={false}
          animate={{ strokeDashoffset: 1 - left / (VOTE_MS / 1000) }}
          transition={{ duration: 1, ease: "linear" }}
        />
      </svg>
      {/* a new key each second replays the bounce */}
      <motion.b
        key={left}
        data-bounce={hurry || undefined}
        initial={hurry ? { y: -34, scale: 1.7 } : { scale: 1.15 }}
        animate={
          hurry
            ? { y: [-34, 0, -15, 0, -5, 0], scale: [1.7, 0.82, 1.14, 0.95, 1.03, 1] }
            : { scale: 1 }
        }
        transition={
          hurry ? { duration: 0.78, times: [0, 0.28, 0.5, 0.7, 0.85, 1] } : { duration: 0.2 }
        }
      >
        {left}
      </motion.b>
    </motion.div>
  );
}

export function Voting({ table }: { table: Table }) {
  const { room, seated, uid, isHost, send } = table;
  const left = useCountdown(table);
  useBots(table);
  const [pending, setPending] = useState<{ seq: number; value: boolean } | null>(null);
  const mine = pending?.seq === room.seq ? pending.value : table.myVote;
  const over = left <= 0;

  const voters = seated.filter((p) => p.votedSeq === room.seq);
  const waitingFor = seated.filter((p) => p.active || p.votedSeq === room.seq);

  // The card leans towards your side.
  const lean = useMotionValue(0);
  const rotate = useTransform(lean, [-1, 0, 1], [-3.2, 0, 3.2]);
  const x = useTransform(lean, [-1, 0, 1], [-9, 0, 9]);
  useEffect(() => {
    const run = animate(lean, mine === null ? 0 : mine ? 1 : -1, {
      type: "spring",
      stiffness: 330,
      damping: 11,
    });
    return () => run.stop();
  }, [mine, lean]);

  useEffect(() => sound.deal(), [room.seq]);
  useEffect(() => {
    if (left > 0 && left <= HURRY) {
      sound.tick(left);
      buzz(left === 1 ? 45 : 22);
    }
  }, [left]);

  const others = voters.filter((p) => p.uid !== uid).length;
  const heard = useRef(0);
  useEffect(() => {
    if (others > heard.current) sound.someone();
    heard.current = others;
  }, [others]);

  const choose = (value: boolean) => {
    if (over || mine === value) return;
    unlockSound();
    setPending({ seq: room.seq, value });
    (value ? sound.yes : sound.no)();
    buzz(28);
    voteBurst(value);
    void send({ type: "vote", seq: room.seq, value }).then((ok) => {
      if (!ok) setPending(null);
    });
  };

  return (
    <main className={`screen voting ${mine === null ? "" : mine ? "side-yes" : "side-no"}`}>
      <div className="aura" aria-hidden />
      <AnimatePresence>
        {left <= HURRY && !over && (
          <motion.div
            key={left}
            className="alarm"
            aria-hidden
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          />
        )}
      </AnimatePresence>

      <TopBar table={table} right={<Clock left={left} />} />

      <div className="table">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={room.seq}
            className="deal"
            initial={{ y: -620, rotate: -22, rotateY: 180 }}
            animate={{ y: 0, rotate: 0, rotateY: 0 }}
            exit={{ x: -460, rotate: -24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 15 }}
          >
            <motion.div style={{ rotate, x }} className="lean">
              <Naipe deckId={room.card!.deckId} text={room.card!.text}>
                <AnimatePresence mode="popLayout">
                  {mine !== null && (
                    <motion.span
                      key={String(mine)}
                      className={`stamp wide ${mine ? "yes" : "no"}`}
                      initial={{ scale: 3.2, opacity: 0, rotate: mine ? 14 : -26 }}
                      animate={{ scale: 1, opacity: 1, rotate: mine ? -8 : -12 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 520, damping: 19 }}
                    >
                      <Thumb down={!mine} />
                      {mine ? "Banco" : "No banco"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Naipe>
            </motion.div>
            {/* Hidden halfway through the turn. Not with backface-visibility: Safari left it on top. */}
            <motion.div
              className="card-back"
              aria-hidden
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ delay: 0.15, duration: 0.01 }}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="seats" aria-hidden>
        {seated.map((p) => {
          const voted = p.votedSeq === room.seq;
          return (
            <motion.span
              key={p.uid}
              className={voted ? "seat voted" : "seat"}
              animate={voted ? { y: [0, -16, 0], scale: [1, 1.22, 1] } : { y: 0, scale: 1 }}
              transition={{ duration: 0.42 }}
            >
              <Avatar player={p} />
            </motion.span>
          );
        })}
      </div>
      <p className="hint" role="status">
        {over
          ? "¡Tiempo!"
          : mine === null
            ? `Votaron ${voters.length} de ${waitingFor.length}`
            : `Votaron ${voters.length} de ${waitingFor.length}. Podés cambiar tu voto.`}
      </p>

      <VoteBar value={mine} disabled={over} onChange={choose} />
      <div className="under">
        {isHost && (
          <button
            type="button"
            className="link"
            onClick={() => send({ type: "skip", seq: room.seq })}
          >
            Pasar esta carta
          </button>
        )}
      </div>
    </main>
  );
}
