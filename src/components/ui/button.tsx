"use client";
import { motion, type HTMLMotionProps } from "motion/react";
import { unlockSound } from "@/client/sound";

type Props = HTMLMotionProps<"button"> & {
  tone?: "gold" | "white" | "dark" | "ghost";
  busy?: boolean;
};

export function Button({ tone = "gold", busy, className = "", onClick, disabled, ...rest }: Props) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 600, damping: 18 }}
      className={`btn ${tone} ${busy ? "busy" : ""} ${className}`}
      disabled={disabled || busy}
      aria-busy={busy}
      onClick={(e) => {
        unlockSound();
        onClick?.(e);
      }}
      {...rest}
    />
  );
}
