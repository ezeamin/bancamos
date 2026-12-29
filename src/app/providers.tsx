"use client";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { listenForTaps } from "@/client/sound";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(listenForTaps, []);
  // Installed on an iPhone, the page is told it has 62px less than it paints (the status bar),
  // which left an empty band at the bottom.
  useEffect(() => {
    if (!(navigator as { standalone?: boolean }).standalone) return;
    const fit = () => {
      const portrait = window.innerHeight >= window.innerWidth;
      const height = portrait ? `${window.screen.height}px` : "100dvh";
      document.documentElement.style.setProperty("--app-h", height);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
