"use client";
import confetti from "canvas-confetti";
import { THUMB_PATH } from "@/components/ui/thumb";

const YELLOW = ["#FFC72C", "#FFE48F", "#FFFFFF"];
const RED = ["#E5354B", "#FFB3BD", "#FFFFFF"];

let thumb: confetti.Shape | null = null;
const thumbShape = () => (thumb ??= confetti.shapeFromPath({ path: THUMB_PATH }));
const base = { disableForReducedMotion: true, zIndex: 60 } as const;

/** A small spray of thumbs from the button you pressed. */
export function voteBurst(value: boolean) {
  void confetti({
    ...base,
    particleCount: 14,
    spread: 60,
    startVelocity: 26,
    ticks: 70,
    scalar: 1.5,
    flat: true,
    origin: { x: value ? 0.74 : 0.26, y: 0.88 },
    shapes: [thumbShape()],
    colors: value ? YELLOW : RED,
  });
}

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

/** You went the other way: a sad drizzle of thumbs pointing down. */
export function drizzle() {
  for (let i = 0; i < 9; i++) {
    setTimeout(() => {
      void confetti({
        ...base,
        particleCount: 2,
        angle: 270,
        spread: 24,
        startVelocity: 7,
        gravity: 0.85,
        ticks: 170,
        scalar: 1.7,
        flat: true,
        origin: { x: 0.08 + Math.random() * 0.84, y: -0.06 },
        shapes: [thumbShape()],
        colors: ["#9DB5AC", "#D5E3DD"],
      });
    }, i * 85);
  }
}
