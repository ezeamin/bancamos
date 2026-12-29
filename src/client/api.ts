"use client";
import type { Action, ActionResult } from "@/domain/actions";
import type { Room } from "@/domain/types";
import { guest, type WebConfig } from "./firebase";

// Phones can have the wrong time: keep the offset measured on the fastest round trip.
let offset = 0;
let bestTrip = Infinity;
export const serverNow = () => Date.now() + offset;

/** Long enough for a sleeping server to wake up. */
const TIMEOUT_MS = 15_000;

export class ActionError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function act(
  config: WebConfig,
  action: Action,
): Promise<{ code?: string; room?: Room | null }> {
  let result: ActionResult;
  try {
    const user = await guest(config);
    const token = await user.getIdToken();
    const sent = Date.now();
    const res = await fetch("/api/room", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(action),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    result = (await res.json()) as ActionResult;
    const trip = Date.now() - sent;
    if (trip < bestTrip) {
      bestTrip = trip;
      offset = result.now - (sent + trip / 2);
    }
  } catch {
    throw new ActionError("offline", "No hay conexión. Revisá internet y probá de nuevo.");
  }
  if (!result.ok) throw new ActionError(result.error, result.message);
  return result;
}
