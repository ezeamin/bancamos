"use client";
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

/** A string remembered on this phone only. */
export function useStored(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
  const set = (next: string) => {
    try {
      localStorage.setItem(key, next);
    } catch {
      // private mode: it just will not be remembered
    }
    listeners.forEach((f) => f());
  };
  return [value, set] as const;
}

export const isMuted = () => read("bancamos:muted") === "1";
