"use client";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { listenForTaps } from "@/client/sound";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(listenForTaps, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
