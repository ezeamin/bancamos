import { z } from "zod";
import { isCode } from "./rules";
import type { Player, Room } from "./types";

const code = z.string().refine(isCode, "code");
const seq = z.number().int().min(0);
const decks = z.array(z.string().max(30)).min(1).max(12);
const name = z.string().max(60);
const pin = z.string().max(10);
const uid = z.string().min(1).max(128);

export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello") }),
  z.object({ type: z.literal("access"), pin }),
  z.object({
    type: z.literal("create"),
    name,
    decks,
    key: z.string().min(8).max(40).optional(),
    pin: pin.optional(),
    mode: z.enum(["classic", "custom"]).optional(),
  }),
  z.object({ type: z.literal("join"), code, name }),
  z.object({ type: z.literal("look"), code }),
  z.object({ type: z.literal("leave"), code }),
  z.object({ type: z.literal("kick"), code, uid }),
  z.object({ type: z.literal("decks"), code, decks }),
  z.object({ type: z.literal("write"), code, phrases: z.array(z.string().max(300)).max(4) }),
  z.object({ type: z.literal("confess"), code, seq }),
  z.object({ type: z.literal("start"), code, seq }),
  z.object({ type: z.literal("next"), code, seq }),
  z.object({ type: z.literal("skip"), code, seq }),
  z.object({ type: z.literal("vote"), code, seq, value: z.boolean() }),
  // test mode only: the host's phone decides when each simulated player votes
  z.object({ type: z.literal("bot"), code, seq, uid }),
  z.object({ type: z.literal("reveal"), code, seq }),
  z.object({ type: z.literal("restart"), code }),
  z.object({ type: z.literal("claim"), code }),
  z.object({ type: z.literal("end"), code }),
]);

export type Action = z.infer<typeof actionSchema>;
/** The table as the server sees it. `room` is null for someone who is not sitting there. */
export type View = { room: Room | null; players: Player[] };
export type ActionResult =
  | ({ ok: true; now: number; code?: string } & Partial<View>)
  | { ok: false; now: number; error: string; message: string };
