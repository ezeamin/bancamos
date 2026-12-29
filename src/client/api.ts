"use client";
import type { Action, ActionResult, View } from "@/domain/actions";
import { guest, retry, type WebConfig } from "./firebase";

// Phones can have the wrong time: keep the offset measured on the fastest round trip.
let offset = 0;
let bestTrip = Infinity;
export const serverNow = () => Date.now() + offset;

/** Long enough for a sleeping server to wake up. */
const TIMEOUT_MS = 15_000;

/** These can be asked again without doing anything twice, so they give up early and insist. */
const INSIST: Partial<Record<Action["type"], { times: number; ms: number }>> = {
  create: { times: 3, ms: 8000 },
  join: { times: 3, ms: 8000 },
  look: { times: 1, ms: 5000 },
};

/** Names one tap on "create", so that asking again never makes a second room. */
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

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
): Promise<{ uid: string; code?: string } & Partial<View>> {
  const { times, ms } = INSIST[action.type] ?? { times: 1, ms: TIMEOUT_MS };
  let uid: string;
  let result: ActionResult;
  const ask = async (token: string) => {
    const sent = Date.now();
    const res = await fetch("/api/room", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(action),
      signal: AbortSignal.timeout(ms),
    });
    const answer = (await res.json()) as ActionResult;
    const trip = Date.now() - sent;
    if (trip < bestTrip) {
      bestTrip = trip;
      offset = answer.now - (sent + trip / 2);
    }
    return answer;
  };
  try {
    const user = await guest(config);
    uid = user.uid;
    const token = await retry(2, () => user.getIdToken());
    result = await retry(times, () => ask(token));
  } catch {
    throw new ActionError("offline", "No hay conexión. Revisá internet y probá de nuevo.");
  }
  if (!result.ok) throw new ActionError(result.error, result.message);
  return { ...result, uid };
}
