"use client";
import confetti from "canvas-confetti";
import { THUMB_PATH } from "@/components/ui/thumb";

const YELLOW = ["#FFC72C", "#FFE48F", "#FFFFFF"];
const RED = ["#E5354B", "#FFB3BD", "#FFFFFF"];

let thumb: confetti.Shape | null = null;
const thumbShape = () => (thumb ??= confetti.shapeFromPath({ path: THUMB_PATH }));
const base = { disableForReducedMotion: true, zIndex: 60 } as const;

/** You matched the table: cannons from both corners. */
export function celebrate(side: boolean, big = false) {
  const colors = big ? [...YELLOW, ...RED, "#8FD3FF", "#B9F0C9"] : side ? YELLOW : RED;
  const volley = (delay: number, count: number) =>
    setTimeout(() => {
      for (const x of [0, 1]) {
        void confetti({
          ...base,
          particleCount: count,
          angle: x ? 122 : 58,
          spread: 62,
          startVelocity: 52,
          scalar: 1.15,
          origin: { x, y: 0.78 },
          shapes: ["square", "circle", thumbShape()],
          colors,
        });
      }
    }, delay);
  volley(0, big ? 70 : 45);
  volley(260, big ? 60 : 30);
  if (big) volley(620, 60);
}
