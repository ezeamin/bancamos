import { actionSchema, type Action, type ActionResult, type View } from "@/domain/actions";
import { checkAccess, requireUnlocked } from "@/server/access";
import { GameError } from "@/server/errors";
import { auth } from "@/server/firebase";
import * as game from "@/server/game";
import { limit } from "@/server/limits";

const MINUTE = 60_000;

/** Sends the table along with the code, so the phone can show it without asking again. */
const seated = async (uid: string, { code }: { code: string }) => ({
  code,
  ...(await game.look(uid, code)),
});

async function run(
  uid: string,
  ip: string,
  a: Action,
): Promise<({ code?: string } & Partial<View>) | void> {
  switch (a.type) {
    case "hello":
      return;
    case "access":
      limit(`access:${ip}`, 40, 60 * MINUTE);
      return checkAccess(uid, a.pin);
    case "create":
      limit(`access:${ip}`, 40, 60 * MINUTE);
      await checkAccess(uid, a.pin ?? "");
      limit(`create:${uid}`, 12, 10 * MINUTE);
      limit(`create:${ip}`, 30, 10 * MINUTE);
      return seated(uid, await game.createRoom(uid, a.name, a.decks, a.key, a.mode));
    case "join":
      await requireUnlocked(uid);
      limit(`join:${uid}`, 20, MINUTE);
      limit(`join:${ip}`, 90, MINUTE);
      return seated(uid, await game.joinRoom(uid, a.code, a.name));
    case "look":
      return game.look(uid, a.code);
    case "leave":
      return game.leaveRoom(uid, a.code);
    case "kick":
      return game.leaveRoom(uid, a.code, a.uid);
    case "decks":
      return game.setDecks(uid, a.code, a.decks);
    case "write":
      return game.write(uid, a.code, a.phrases);
    case "confess":
      return game.confess(uid, a.code, a.seq);
    case "start":
    case "next":
    case "skip":
      return game.deal(uid, a.code, a.seq, a.type, ip);
    case "vote":
      return game.vote(uid, a.code, a.seq, a.value);
    case "bot":
      return game.botVote(uid, a.code, a.seq, a.uid);
    case "reveal":
      await game.reveal(a.code, a.seq);
      return game.look(uid, a.code);
    case "restart":
      return game.restart(uid, a.code);
    case "claim":
      return game.claimHost(uid, a.code);
    case "end":
      return game.endRoom(uid, a.code);
  }
}

const reply = (body: ActionResult, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const fail = (error: string, message: string, status: number) =>
    reply({ ok: false, now: Date.now(), error, message }, status);

  let uid: string;
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    uid = (await auth.verifyIdToken(token)).uid;
  } catch (e) {
    // the reason only: never the token or who sent it
    console.warn("sign-in refused", (e as { code?: string }).code ?? "unknown");
    return fail("auth", "Se cortó la sesión. Recargá la página.", 401);
  }

  try {
    const parsed = actionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad-request", "Ese pedido no es válido.", 400);
    // Cloud Run's front end appends the real client address last
    const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
    limit(`any:${uid}`, 240, MINUTE);
    const result = await run(uid, ip, parsed.data);
    return reply({ ok: true, now: Date.now(), ...result });
  } catch (e) {
    if (e instanceof GameError) return fail(e.code, e.message, e.status);
    // names go only to the private log of games: never here, nor votes or codes
    console.error("room action failed", e instanceof Error ? e.message : "unknown");
    return fail("server", "Algo falló de nuestro lado. Probá de nuevo.", 500);
  }
}
