import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { Timestamp } from "firebase-admin/firestore";
import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DECK_IDS } from "@/domain/decks";
import { CLAIM_AFTER_MS, GRACE_MS, ROUNDS } from "@/domain/rules";
import type { Player, Room } from "@/domain/types";
import { db } from "./firebase";
import * as game from "./game";
import { statsRef } from "./stats";

const DECKS = ["la-banda", "polemica"];
const room = async (code: string) => (await db.doc(`rooms/${code}`).get()).data() as Room;
const player = async (code: string, uid: string) =>
  (await db.doc(`rooms/${code}/players/${uid}`).get()).data() as Player;

async function table(...uids: string[]) {
  const { code } = await game.createRoom(uids[0]!, uids[0]!, DECKS);
  for (const u of uids.slice(1)) await game.joinRoom(u, code, u);
  return code;
}
const start = async (code: string, host: string) => {
  await game.deal(host, code, (await room(code)).seq, "start");
  return room(code);
};
/** Moves the deadline to the past, as if the ten seconds were over. */
const timeUp = (code: string) =>
  db.doc(`rooms/${code}`).update({ deadline: Date.now() - GRACE_MS - 1 });

let env: RulesTestEnvironment;

beforeAll(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Run with `pnpm test:ci`");
  for (const id of DECK_IDS) {
    await db.doc(`decks/${id}`).set({ cards: Array.from({ length: 12 }, (_, i) => `${id} ${i}`) });
  }
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(":");
  env = await initializeTestEnvironment({
    projectId: "demo-bancamos",
    firestore: { host: host!, port: Number(port), rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(() => env.cleanup());

describe("a round", () => {
  it("reveals as soon as everybody voted, even when they vote at the same time", async () => {
    const uids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const code = await table(...uids);
    const { seq } = await start(code, "p0");
    await Promise.all(uids.map((u, i) => game.vote(u, code, seq, i % 3 === 0)));
    const r = await room(code);
    expect(r.phase).toBe("reveal");
    expect(Object.keys(r.history[0]!.votes)).toHaveLength(12);
  });

  it("does not reveal early and ignores repeated requests", async () => {
    const code = await table("a", "b", "c");
    const { seq } = await start(code, "a");
    await game.vote("a", code, seq, true);
    await game.reveal(code, seq);
    expect((await room(code)).phase).toBe("voting");

    await timeUp(code);
    await Promise.all([1, 2, 3, 4].map(() => game.reveal(code, seq)));
    const r = await room(code);
    expect(r.phase).toBe("reveal");
    expect(r.history).toHaveLength(1);
    expect(r.history[0]!.votes).toEqual({ a: true });
  });

  it("keeps the last vote when someone changes their mind", async () => {
    const code = await table("a", "b");
    const { seq } = await start(code, "a");
    await game.vote("a", code, seq, true);
    await game.vote("a", code, seq, false);
    await game.vote("b", code, seq, true);
    expect((await room(code)).history[0]!.votes).toEqual({ a: false, b: true });
  });

  it("rejects votes for another card, out of time or from outside", async () => {
    const code = await table("a", "b");
    const { seq } = await start(code, "a");
    await expect(game.vote("a", code, seq - 1, true)).rejects.toMatchObject({ code: "late" });
    await expect(game.vote("x", code, seq, true)).rejects.toMatchObject({ code: "not-seated" });
    await timeUp(code);
    await expect(game.vote("a", code, seq, true)).rejects.toMatchObject({ code: "late" });
  });

  it("stops waiting for someone who misses two cards, until they vote again", async () => {
    const code = await table("a", "b");
    let { seq } = await start(code, "a");
    for (let i = 0; i < 2; i++) {
      await game.vote("a", code, seq, true);
      await timeUp(code);
      await game.reveal(code, seq);
      await game.deal("a", code, seq, "next");
      seq = (await room(code)).seq;
    }
    expect((await player(code, "b")).active).toBe(false);
    await game.vote("b", code, seq, true);
    expect((await player(code, "b")).active).toBe(true);
    await game.vote("a", code, seq, true);
    expect((await room(code)).phase).toBe("reveal");
  });

  it("skipping a card does not use up a round or reveal votes", async () => {
    const code = await table("a", "b");
    const first = await start(code, "a");
    await game.vote("b", code, first.seq, true);
    await game.deal("a", code, first.seq, "skip");
    const r = await room(code);
    expect(r).toMatchObject({ phase: "voting", round: 1, seq: first.seq + 1, history: [] });
    expect(r.card!.id).not.toBe(first.card!.id);
  });
});

describe("a game", () => {
  it("lasts ten rounds, never repeats a card and restarts with everybody in place", async () => {
    const code = await table("a", "b");
    const seen = new Set<string>();
    for (let match = 0; match < 2; match++) {
      let r = await start(code, "a");
      for (let i = 1; i <= ROUNDS; i++) {
        expect(r.round).toBe(i);
        seen.add(r.card!.id);
        await game.vote("a", code, r.seq, true);
        await game.vote("b", code, r.seq, i % 2 === 0);
        await game.deal("a", code, r.seq, "next");
        await game.deal("a", code, r.seq, "next"); // double tap
        r = await room(code);
      }
      expect(r).toMatchObject({ phase: "summary", round: ROUNDS });
      expect(r.history).toHaveLength(ROUNDS);
      await game.restart("a", code);
      expect(await room(code)).toMatchObject({
        phase: "lobby",
        round: 0,
        history: [],
        deckIds: DECKS,
        hostUid: "a",
      });
      expect(await player(code, "b")).toMatchObject({ name: "b", status: "in", active: true });
    }
    expect(seen.size).toBe(ROUNDS * 2);
  });

  it("only lets the host drive, and never alone", async () => {
    const code = await table("a");
    await expect(game.deal("a", code, 0, "start")).rejects.toMatchObject({ code: "alone" });
    await game.joinRoom("b", code, "b");
    await expect(game.deal("b", code, 0, "start")).rejects.toMatchObject({ code: "host-only" });
    await expect(game.restart("b", code)).rejects.toMatchObject({ code: "host-only" });
    await expect(game.endRoom("b", code)).rejects.toMatchObject({ code: "host-only" });
  });
});

describe("the table", () => {
  it("rejects a repeated name but lets you come back as yourself", async () => {
    const code = await table("Jose", "b");
    await expect(game.joinRoom("c", code, " JOSÉ ")).rejects.toMatchObject({ code: "name-taken" });
    await expect(game.joinRoom("Jose", code, "José")).resolves.toEqual({ code });
  });

  it("hands the host over, keeps kicked players out and deletes an empty room", async () => {
    const code = await table("a", "b", "c");
    await game.leaveRoom("a", code);
    expect((await room(code)).hostUid).toBe("b");
    await game.leaveRoom("b", code, "c");
    await expect(game.joinRoom("c", code, "c")).rejects.toMatchObject({ code: "kicked" });
    await game.leaveRoom("b", code);
    expect((await db.doc(`rooms/${code}`).get()).exists).toBe(false);
    expect((await db.collection(`rooms/${code}/players`).get()).empty).toBe(true);
  });

  it("reveals when the only one missing leaves", async () => {
    const code = await table("a", "b", "c");
    const { seq } = await start(code, "a");
    await game.vote("a", code, seq, true);
    await game.vote("b", code, seq, true);
    await game.leaveRoom("c", code);
    expect((await room(code)).phase).toBe("reveal");
  });

  it("lets someone take over only after a long silence", async () => {
    const code = await table("a", "b");
    await expect(game.claimHost("b", code)).rejects.toMatchObject({ code: "not-yet" });
    await db.doc(`rooms/${code}`).update({ updatedAt: Date.now() - CLAIM_AFTER_MS - 1 });
    await game.claimHost("b", code);
    expect((await room(code)).hostUid).toBe("b");
  });

  it("treats an expired room as gone", async () => {
    const code = await table("a", "b");
    await db.doc(`rooms/${code}`).update({ expiresAt: Timestamp.fromMillis(Date.now() - 1) });
    await expect(game.joinRoom("c", code, "c")).rejects.toMatchObject({ code: "gone" });
  });
});

describe("security rules", () => {
  it("keeps votes secret and phones read-only", async () => {
    const code = await table("a", "b");
    const { seq } = await start(code, "a");
    await game.vote("a", code, seq, true);

    const b = env.authenticatedContext("b").firestore();
    await assertSucceeds(getDoc(doc(b, `rooms/${code}`)));
    await assertSucceeds(getDocs(collection(b, `rooms/${code}/players`)));
    await assertSucceeds(getDoc(doc(b, `rooms/${code}/votes/b`)));
    await assertFails(getDoc(doc(b, `rooms/${code}/votes/a`)));
    await assertFails(getDocs(collection(b, `rooms/${code}/votes`)));
    await assertFails(getDoc(doc(b, `rooms/${code}/private/pile`)));
    await assertFails(getDoc(doc(b, "decks/polemica")));
    await assertFails(setDoc(doc(b, `rooms/${code}/votes/b`), { seq, value: true }));
    await assertFails(setDoc(doc(b, `rooms/${code}`), { hostUid: "b" }, { merge: true }));

    const outsider = env.authenticatedContext("x").firestore();
    await assertSucceeds(getDoc(doc(outsider, `rooms/${code}/players/x`)));
    await assertFails(getDoc(doc(outsider, `rooms/${code}`)));
    await assertFails(getDocs(collection(outsider, `rooms/${code}/players`)));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), `rooms/${code}`)));

    await game.leaveRoom("a", code, "b");
    await assertFails(getDoc(doc(b, `rooms/${code}`)));
  });
});

describe("the room that travels with an answer", () => {
  it("shows the reveal to whoever sits at the table, and nothing to the rest", async () => {
    const code = await table("k1", "k2");
    const { seq } = await start(code, "k1");
    await Promise.all(["k1", "k2"].map((u) => game.vote(u, code, seq, true)));
    const { room: seen } = await game.look("k1", code);
    expect(seen).toMatchObject({ phase: "reveal", seq });
    expect(seen).not.toHaveProperty("expiresAt");
    expect(await game.look("stranger", code)).toEqual({ room: null, players: [] });
  });
});

describe("totals per card", () => {
  it("adds up votes once per reveal, and phones cannot read them", async () => {
    const code = await table("s1", "s2", "s3");
    const { seq, card } = await start(code, "s1");
    const before = (await statsRef(card!.text).get()).data() ?? { banco: 0, noBanco: 0, rounds: 0 };
    await game.vote("s1", code, seq, true);
    await game.vote("s2", code, seq, false);
    await game.vote("s2", code, seq, true); // changed their mind: counts once
    await game.vote("s3", code, seq, false);
    await game.reveal(code, seq);
    const after = (await statsRef(card!.text).get()).data()!;
    expect(after.banco - before.banco).toBe(2);
    expect(after.noBanco - before.noBanco).toBe(1);
    expect(after.rounds - before.rounds).toBe(1);

    const phone = env.authenticatedContext("s1").firestore();
    await assertFails(getDocs(collection(phone, "stats")));
  });
});

describe("test mode", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("plays with one person, made-up cards and no totals", async () => {
    vi.stubEnv("DEBUG_GAME", "true");
    const code = await table("solo");
    const { seq, card } = await start(code, "solo");
    expect(card!.id).toMatch(/^test:/);
    await game.vote("solo", code, seq, true);
    for (let i = 1; i <= 5; i++) await game.botVote("solo", code, seq, `bot-${i}`);
    const r = await room(code);
    expect(r.phase).toBe("reveal");
    expect(Object.keys(r.history[0]!.votes)).toHaveLength(6);
    expect((await statsRef(card!.text).get()).exists).toBe(false);

    // nobody real is left: bots never inherit the room
    await game.leaveRoom("solo", code);
    expect((await db.doc(`rooms/${code}`).get()).exists).toBe(false);
  });

  it("does not exist in the real game", async () => {
    const code = await table("r1", "r2");
    const { seq } = await start(code, "r1");
    await expect(game.botVote("r1", code, seq, "r2")).rejects.toMatchObject({ code: "debug-only" });
    expect((await player(code, "bot-1")) ?? null).toBeNull();
  });
});
