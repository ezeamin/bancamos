import "server-only";
import { GameError } from "./errors";

/**
 * Sliding windows in memory, per instance. Nothing about the caller is stored. Limits per
 * connection are loose on purpose: a whole table usually shares one Wi-Fi.
 */
const hits = new Map<string, number[]>();

export function limit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (now - times.at(-1)! > windowMs) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    throw new GameError("slow-down", "Demasiados intentos seguidos. Esperá un minuto.", 429);
  }
  recent.push(now);
  hits.set(key, recent);
}
