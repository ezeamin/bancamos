"use client";
import { useStored } from "./storage";

/**
 * What I wrote, remembered on this phone only: the server never sends it back, so that nobody
 * else can find out. Holds one room at a time.
 */
export function useMyPhrases(code: string) {
  const [raw, set] = useStored("bancamos:phrases");
  let mine: string[] = [];
  try {
    const saved = JSON.parse(raw) as { code: string; texts: string[] };
    if (saved.code === code) mine = saved.texts;
  } catch {
    // nothing written yet
  }
  return [mine, (texts: string[]) => set(JSON.stringify({ code, texts }))] as const;
}
