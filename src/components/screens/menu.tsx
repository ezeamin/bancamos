"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { muteSound, sound, unlockSound } from "@/client/sound";
import { useStored } from "@/client/storage";
import { Avatar } from "@/components/ui/avatar";
import { Sheet } from "@/components/ui/sheet";
import type { Table } from "./room";

export function Menu({
  table,
  open,
  onClose,
}: {
  table: Table;
  open: boolean;
  onClose: () => void;
}) {
  const { room, seated, isHost, uid, send } = table;
  const solo = room.mode === "solo";
  const router = useRouter();
  const [muted, setMuted] = useStored("bancamos:muted");
  const [sure, setSure] = useState("");

  const close = () => {
    setSure("");
    onClose();
  };
  const toggleSound = () => {
    if (muted === "1") {
      setMuted("");
      unlockSound();
      sound.win(); // so you hear that it is back
    } else {
      setMuted("1");
      muteSound();
    }
  };
  /** First tap asks, second tap does it. */
  const confirm = (key: string, run: () => void) => () => (sure === key ? run() : setSure(key));

  return (
    <Sheet open={open} onClose={close} title={solo ? "Tu partida" : `Sala ${room.code}`}>
      {!solo && (
        <ul className="menu-people">
          {seated.map((p) => (
            <li key={p.uid}>
              <Avatar player={p} />
              <span>
                {p.name}
                {p.uid === uid && " (vos)"}
                <small>
                  {[p.uid === room.hostUid && "Anfitrión", !p.active && "Ausente"]
                    .filter(Boolean)
                    .join(", ")}
                </small>
              </span>
              {isHost && p.uid !== uid && (
                <button
                  type="button"
                  className="link"
                  onClick={confirm(p.uid, () => {
                    setSure("");
                    void send({ type: "kick", uid: p.uid });
                  })}
                >
                  {sure === p.uid ? "¿Seguro?" : "Sacar"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="menu-actions">
        <button type="button" onClick={toggleSound}>
          {muted === "1" ? "Activar sonidos" : "Silenciar sonidos"}
        </button>
        {isHost && !solo && room.phase !== "lobby" && (
          <button
            type="button"
            onClick={confirm("restart", () => {
              close();
              void send({ type: "restart" });
            })}
          >
            {sure === "restart" ? "¿Seguro? Se pierde esta partida" : "Volver a la sala de espera"}
          </button>
        )}
        <button
          type="button"
          onClick={confirm("leave", async () => {
            if (await send({ type: "leave" })) router.push("/");
          })}
        >
          {sure === "leave"
            ? "¿Seguro que te vas?"
            : solo
              ? "Salir de la partida"
              : "Salir de la sala"}
        </button>
        {isHost && !solo && (
          <button
            type="button"
            className="danger"
            onClick={confirm("end", () => {
              close();
              void send({ type: "end" });
            })}
          >
            {sure === "end" ? "¿Seguro? Se cierra para todos" : "Terminar la sala"}
          </button>
        )}
      </div>
    </Sheet>
  );
}
