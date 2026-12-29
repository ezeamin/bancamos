"use client";
import { animate, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { celebrate } from "@/client/fx";
import { buzz, sound } from "@/client/sound";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { affinityFor } from "@/domain/results";
import type { Table } from "./room";
import { TopBar } from "./top-bar";

const title = (pct: number) =>
  pct >= 80
    ? "Sos la voz de la mesa"
    : pct >= 60
      ? "En buena sintonía"
      : pct >= 40
        ? "Mitad y mitad"
        : pct >= 20
          ? "Vivís a contramano"
          : "¿Seguro que son amigos?";

export function Summary({ table }: { table: Table }) {
  const { room, uid, who, isHost, host, send } = table;
  const [busy, setBusy] = useState(false);
  const me = useMemo(() => affinityFor(uid, room.history), [uid, room.history]);
  const number = useRef<HTMLSpanElement>(null);
  const pct = me.overall;

  useEffect(() => {
    if (pct === null) return;
    sound.drum();
    const count = animate(0, pct, {
      duration: 1.5,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => {
        if (number.current) number.current.textContent = `${Math.round(v)}%`;
      },
    });
    const party = setTimeout(() => {
      sound.finale();
      buzz([40, 40, 40, 40, 90]);
      celebrate(true, true);
    }, 1450);
    return () => {
      count.stop();
      clearTimeout(party);
    };
  }, [pct]);

  const others = me.others.filter((o) => who(o.uid));
  const best = others[0];
  const worst = others.at(-1);
  const contrast = others.length > 1 && best && worst && best.pct !== worst.pct;

  return (
    <main className="screen summary">
      <TopBar table={table} />
      <div className="col scroll grow">
        {pct === null ? (
          <div className="col middle">
            <h1 className="wide">Miraste de afuera</h1>
            <p className="lead">No votaste ninguna carta, así que no hay con qué compararte.</p>
          </div>
        ) : (
          <>
            <p className="lead tight">Coincidiste con la mesa</p>
            <motion.h1
              className={`wide total ${pct === 100 ? "full" : ""}`}
              aria-label={`${pct}%`}
              initial={{ scale: 0.4 }}
              animate={{ scale: [0.4, 1, 1, 1.16, 1] }}
              transition={{ duration: 1.9, times: [0, 0.2, 0.76, 0.86, 1] }}
            >
              <span ref={number}>0%</span>
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5, type: "spring", stiffness: 300, damping: 20 }}
            >
              <h2 className="wide small-title">{title(pct)}</h2>
              <p className="lead tight">
                Votaste con la mayoría en {me.withMajority} de {me.voted}{" "}
                {me.voted === 1 ? "carta" : "cartas"}.
              </p>
            </motion.div>

            {contrast && (
              <div className="duo">
                {[
                  { o: best, label: "Tu media naranja", cls: "best" },
                  { o: worst, label: "Tu polo opuesto", cls: "worst" },
                ].map(({ o, label, cls }, i) => (
                  <motion.div
                    key={cls}
                    className={`duo-card ${cls}`}
                    initial={{ y: 80, rotate: i ? 14 : -14, opacity: 0 }}
                    animate={{ y: 0, rotate: i ? 1.5 : -1.5, opacity: 1 }}
                    transition={{
                      delay: 1.8 + i * 0.18,
                      type: "spring",
                      stiffness: 260,
                      damping: 15,
                    }}
                  >
                    <Avatar player={who(o.uid)!} className="big" />
                    <small>{label}</small>
                    <b>{who(o.uid)!.name}</b>
                    <span className="wide">{o.pct}%</span>
                  </motion.div>
                ))}
              </div>
            )}

            <ul className="bars" aria-label="Coincidencia con cada jugador">
              {others.map((o, i) => (
                <motion.li
                  key={o.uid}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 2.1 + i * 0.07 }}
                >
                  <Avatar player={who(o.uid)!} />
                  <span className="bar-name">{who(o.uid)!.name}</span>
                  <span className="bar">
                    <motion.i
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: o.pct / 100 }}
                      transition={{
                        delay: 2.2 + i * 0.07,
                        type: "spring",
                        stiffness: 110,
                        damping: 14,
                      }}
                    />
                  </span>
                  <b>{o.pct}%</b>
                </motion.li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="dock">
        {isHost ? (
          <Button
            busy={busy}
            onClick={async () => {
              setBusy(true);
              if (!(await send({ type: "restart" }))) setBusy(false);
            }}
          >
            Jugar otra vez
          </Button>
        ) : (
          <p className="waiting">Si {host?.name ?? "el anfitrión"} quiere, hay revancha</p>
        )}
      </div>
    </main>
  );
}
