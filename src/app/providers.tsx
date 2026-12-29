"use client";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { listenForTaps } from "@/client/sound";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(listenForTaps, []);
  // Installed on an iPhone with a see-through status bar, the page ends 62px above the screen.
  useEffect(() => {
    if (!(navigator as { standalone?: boolean }).standalone) return;
    const check = () => {
      const probe = document.createElement("i");
      probe.style.cssText = "position:absolute;visibility:hidden;height:env(safe-area-inset-top)";
      document.body.append(probe);
      const underStatusBar = probe.offsetHeight > 0;
      probe.remove();
      const missing = window.screen.height - window.innerHeight;
      document.documentElement.classList.toggle("short-page", underStatusBar && missing > 30);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
