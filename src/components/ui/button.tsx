"use client";
import type { ButtonHTMLAttributes } from "react";
import { unlockSound } from "@/client/sound";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "gold" | "white" | "dark" | "ghost";
  busy?: boolean;
};

export function Button({ tone = "gold", busy, className = "", onClick, disabled, ...rest }: Props) {
  return (
    <button
      type="button"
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
