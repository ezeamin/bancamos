import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { Timestamp, type Transaction } from "firebase-admin/firestore";
import { DECK_IDS, OWN_DECK } from "@/domain/decks";
import {
  CLAIM_AFTER_MS,
  CODE_LENGTH,
  CODE_LETTERS,
  DEAL_MS,
  GRACE_MS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MISSED_TO_AWAY,
  PHRASES,
  ROOM_TTL_MS,
  ROUNDS,
  VOTE_MS,
  cleanName,
  cleanPhrase,
  nameKey,
} from "@/domain/rules";
import type { View } from "@/domain/actions";
import type { Card, Mode, Player, Room, Votes } from "@/domain/types";
import { allCards, buildPile, shuffle } from "./cards";
import { BOT_NAMES, botLean, debugOn, isTestCard } from "./debug";
import { GameError } from "./errors";
import { db } from "./firebase";
import { logJoin, logProgress, logStart } from "./games";
import { countVotes } from "./stats";

type Stored<T> = T & { expiresAt: Timestamp };

const rooms = db.collection("rooms");
const roomRef = (code: string) => rooms.doc(code);
const playersRef = (code: string) => roomRef(code).collection("players");
const votesRef = (code: string) => roomRef(code).collection("votes");
const pileRef = (code: string) => roomRef(code).collection("private").doc("pile");

/** What one player wrote. In `private`, which no phone can read. */
const phrasesRef = (code: string, uid: string) =>
  roomRef(code).collection("private").doc(`phrases-${uid}`);
type Own = Record<string, { uid: string; text: string }>;

/** The entry of the game being played, in the private log. */
const gameIdOf = (pile: FirebaseFirestore.DocumentSnapshot) =>
  (pile.get("gameId") as string | undefined) ?? "";

const gone = () => new GameError("gone", "Esa sala no existe o ya terminó.", 404);
const notSeated = () => new GameError("not-seated", "No estás en esta sala.", 403);
const hostOnly = () => new GameError("host-only", "Eso lo maneja el anfitrión.", 403);

function readRoom(snap: FirebaseFirestore.DocumentSnapshot): Stored<Room> {
  const room = snap.data() as Stored<Room> | undefined;
  if (!room || room.expiresAt.toMillis() < Date.now()) throw gone();
  return room;
}

async function loadTable(tx: Transaction, code: string) {
  const [roomSnap, playersSnap] = await Promise.all([
    tx.get(roomRef(code)),
    tx.get(playersRef(code)),
  ]);
  const room = readRoom(roomSnap);
  const players = playersSnap.docs.map((d) => d.data() as Stored<Player>);
  return { room, players, seated: players.filter((p) => p.status === "in") };
}

function requireHost(room: Room, uid: string) {
  if (room.hostUid !== uid) throw hostOnly();
}

const validName = (raw: string) => {
  const name = cleanName(raw);
  if (!name) throw new GameError("name", "Escribí tu nombre para jugar.", 400);
  return name;
};

const validDecks = (ids: string[]) => {
  const decks = DECK_IDS.filter((id) => ids.includes(id));
  if (!decks.length) throw new GameError("decks", "Elegí al menos una categoría.", 400);
  return decks;
};

const newPlayer = (uid: string, name: string, color: number, expiresAt: Timestamp) => ({
  uid,
  name,
  color,
  joinedAt: Date.now(),
  status: "in" as const,
  active: true,
  missed: 0,
  votedSeq: 0,
  expiresAt,
});

/** The same seed always gives the same code. */
const codeFrom = (seed: string) =>
  Array.from(
    createHash("sha256").update(seed).digest().subarray(0, CODE_LENGTH),
    (byte) => CODE_LETTERS[byte % CODE_LETTERS.length],
  ).join("");

/** `key` names one tap on "create": a phone that asks again with it gets the same room back. */
export async function createRoom(
  uid: string,
  rawName: string,
  deckIds: string[],
  key: string = randomUUID(),
  mode: Mode = "classic",
) {
  const name = validName(rawName);
  const decks = validDecks(deckIds);
  const now = Date.now();
  const expiresAt = Timestamp.fromMillis(now + ROOM_TTL_MS);

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = codeFrom(`${uid}:${key}:${attempt}`);
    const created = await db.runTransaction(async (tx) => {
      // an expired room may still hold the code until TTL sweeps it: just try another one
      const taken = await tx.get(roomRef(code));
      if (taken.exists) return taken.get("hostUid") === uid && taken.get("createKey") === key;
      const room: Stored<Room> & { createKey: string } = {
        createKey: key,
        code,
        hostUid: uid,
        phase: "lobby",
        mode,
        deckIds: decks,
        round: 0,
        seq: 0,
        card: null,
        opensAt: 0,
        deadline: 0,
        updatedAt: now,
        history: [],
        expiresAt,
      };
      tx.create(roomRef(code), room);
      tx.create(playersRef(code).doc(uid), newPlayer(uid, name, 0, expiresAt));
      if (debugOn() && mode !== "solo") {
        BOT_NAMES.forEach((bot, i) => {
          const id = `bot-${i + 1}`;
          const seat = { ...newPlayer(id, bot, i + 1, expiresAt), bot: true };
          tx.create(playersRef(code).doc(id), seat);
        });
      }
      tx.create(pileRef(code), { cards: [], used: [], expiresAt });
      return true;
    });
    if (created) return { code };
  }
  throw new GameError("busy", "No pudimos crear la sala. Probá de nuevo.", 503);
}

export async function joinRoom(uid: string, code: string, rawName: string) {
  const name = validName(rawName);
  return db.runTransaction(async (tx) => {
    const { room, players, seated } = await loadTable(tx, code);
    const playing = room.phase === "voting" || room.phase === "reveal";
    const pile = playing ? await tx.get(pileRef(code)) : null;
    const me = players.find((p) => p.uid === uid);
    if (me?.status === "kicked") {
      throw new GameError("kicked", "El anfitrión te sacó de esta sala.", 403);
    }
    if (room.mode === "solo" && me?.status !== "in") {
      throw new GameError("solo", "Esa partida es de un solo jugador.");
    }
    if (me?.status !== "in" && seated.length >= MAX_PLAYERS) {
      throw new GameError("full", `La sala está llena: entran hasta ${MAX_PLAYERS}.`);
    }
    if (seated.some((p) => p.uid !== uid && nameKey(p.name) === nameKey(name))) {
      throw new GameError("name-taken", "Ya hay alguien con ese nombre. Probá con otro.");
    }
    if (me) {
      tx.update(playersRef(code).doc(uid), { name, status: "in", active: true, missed: 0 });
    } else {
      const used = new Set(seated.map((p) => p.color));
      let color = 0;
      while (used.has(color)) color++;
      tx.create(playersRef(code).doc(uid), newPlayer(uid, name, color, room.expiresAt));
    }
    if (pile) logJoin(tx, gameIdOf(pile), name);
    return { code };
  });
}

export async function leaveRoom(uid: string, code: string, targetUid = uid) {
  await db.runTransaction(async (tx) => {
    const { room, seated } = await loadTable(tx, code);
    const target = seated.find((p) => p.uid === targetUid);
    if (targetUid !== uid) {
      requireHost(room, uid);
      if (!target) return;
    }
    if (!target) throw notSeated();
    const rest = seated.filter((p) => p.uid !== targetUid && !p.bot);
    tx.update(playersRef(code).doc(targetUid), {
      status: targetUid === uid ? "left" : "kicked",
      active: false,
      votedSeq: -1,
    });
    if (room.hostUid === targetUid && rest.length) {
      const heir = [...rest].sort(
        (a, b) => Number(b.active) - Number(a.active) || a.joinedAt - b.joinedAt,
      )[0]!;
      tx.update(roomRef(code), { hostUid: heir.uid, updatedAt: Date.now() });
    }
  });
  const left = await playersRef(code).where("status", "==", "in").get();
  if (left.docs.every((d) => d.get("bot"))) await db.recursiveDelete(roomRef(code));
  else await revealIfEverybodyVoted(code);
}

export async function setDecks(uid: string, code: string, deckIds: string[]) {
  const decks = validDecks(deckIds);
  await db.runTransaction(async (tx) => {
    const room = readRoom(await tx.get(roomRef(code)));
    requireHost(room, uid);
    if (room.phase !== "lobby") throw new GameError("phase", "La partida ya empezó.");
    tx.update(roomRef(code), { deckIds: decks, updatedAt: Date.now() });
    // the pile is rebuilt when the game starts; `used` keeps cards from repeating between games
    tx.update(pileRef(code), { cards: [] });
  });
}

/** Saves the cards a player wrote for a custom game. The table only learns how many. */
export async function write(uid: string, code: string, raw: string[]) {
  const texts = [...new Set(raw.map(cleanPhrase).filter(Boolean))].slice(0, PHRASES);
  if (!texts.length) throw new GameError("phrases", "Escribí al menos una frase.", 400);
  await db.runTransaction(async (tx) => {
    const { room, seated } = await loadTable(tx, code);
    if (!seated.some((p) => p.uid === uid)) throw notSeated();
    if (room.mode !== "custom" || room.phase !== "lobby") {
      throw new GameError("phase", "La partida ya empezó.");
    }
    tx.set(phrasesRef(code, uid), { uid, texts, expiresAt: room.expiresAt });
    tx.update(playersRef(code).doc(uid), { phrases: texts.length });
  });
}

/** The author of the card on the table owns up. Nobody else can say it for them. */
export async function confess(uid: string, code: string, seq: number) {
  await db.runTransaction(async (tx) => {
    const [roomSnap, pileSnap] = await Promise.all([tx.get(roomRef(code)), tx.get(pileRef(code))]);
    const room = readRoom(roomSnap);
    const last = room.history.at(-1);
    if (room.phase !== "reveal" || room.seq !== seq || !last || last.author) return;
    const own = (pileSnap.get("own") as Own | undefined) ?? {};
    if (own[last.card.id]?.uid !== uid) {
      throw new GameError("not-yours", "Esa frase no es tuya.", 403);
    }
    tx.update(roomRef(code), {
      history: [...room.history.slice(0, -1), { ...last, author: uid }],
      updatedAt: Date.now(),
    });
  });
}

/** Gives every card written by the players a random id, which says nothing about its author. */
async function collectOwn(tx: Transaction, code: string, seated: Player[]): Promise<Own> {
  const authors = shuffle(seated.filter((p) => p.phrases));
  if (!authors.length) throw new GameError("phrases", "Falta que alguien escriba una frase.");
  const snaps = await tx.getAll(...authors.map((p) => phrasesRef(code, p.uid)));
  const own: Own = {};
  const hands = snaps.map((snap) => ({
    uid: snap.get("uid") as string,
    texts: shuffle((snap.get("texts") as string[] | undefined) ?? []),
  }));
  // one from each before anyone's second, so in a big table everybody gets a card in
  for (let i = 0; i < PHRASES; i++) {
    for (const { uid, texts } of hands) {
      const text = texts[i];
      if (text) own[`own:${randomUUID()}`] = { uid, text };
    }
  }
  return own;
}

/**
 * Deals the next card. `from` is the card the host was looking at, so a double tap does nothing.
 * Resolves to the mode of the room.
 */
export async function deal(
  uid: string,
  code: string,
  from: number,
  mode: "start" | "next" | "skip",
  ip = "",
) {
  const cards = await allCards();
  return db.runTransaction(async (tx) => {
    const [{ room, seated }, pileSnap] = await Promise.all([
      loadTable(tx, code),
      tx.get(pileRef(code)),
    ]);
    requireHost(room, uid);
    const solo = room.mode === "solo";
    if (room.seq !== from) return room.mode;
    // alone there is no reveal, and the next game starts right from the end of this one
    const ready = solo
      ? mode === "start"
        ? room.phase === "lobby" || room.phase === "summary"
        : room.phase === "voting"
      : room.phase === { start: "lobby", next: "reveal", skip: "voting" }[mode];
    if (!ready) return room.mode;
    if (mode === "start" && !solo && seated.length < MIN_PLAYERS) {
      throw new GameError("alone", "Hacen falta al menos dos personas.");
    }
    const now = Date.now();
    if (mode === "next" && room.round >= ROUNDS) {
      tx.update(roomRef(code), { phase: "summary", updatedAt: now });
      logProgress(tx, gameIdOf(pileSnap), { finished: true });
      return room.mode;
    }

    const custom = room.mode === "custom";
    const own = !custom
      ? {}
      : mode === "start"
        ? await collectOwn(tx, code, seated)
        : ((pileSnap.get("own") as Own | undefined) ?? {});
    let pile = ((pileSnap.get("cards") as string[]) ?? []).filter((id) => cards.has(id) || own[id]);
    let used = (pileSnap.get("used") as string[]) ?? [];
    if (!pile.length) {
      pile = buildPile(cards.values(), room.deckIds, new Set(used));
      if (!pile.length) {
        // every card of these decks was played: start over, minus the ones from this game
        used = solo
          ? used.slice(used.length - (mode === "start" ? 0 : room.round))
          : room.history.map((r) => r.card.id);
        pile = buildPile(cards.values(), room.deckIds, new Set(used));
      }
    }
    if (custom && mode === "start") {
      // what the players wrote goes among the first ten cards; the decks fill the gaps
      const ids = Object.keys(own);
      const gaps = Math.max(0, ROUNDS - ids.length);
      pile = [
        ...shuffle([...ids.slice(0, ROUNDS), ...pile.slice(0, gaps)]),
        ...ids.slice(ROUNDS),
        ...pile.slice(gaps),
      ];
    }
    const id = pile.shift()!;
    const written = own[id];
    const card: Card = written ? { id, deckId: OWN_DECK.id, text: written.text } : cards.get(id)!;
    const round = mode === "start" ? 1 : mode === "skip" ? room.round : room.round + 1;
    const gameId = mode === "start" ? logStart(tx, room, seated, ip) : gameIdOf(pileSnap);
    if (mode !== "start") logProgress(tx, gameId, { rounds: round });
    tx.update(pileRef(code), {
      cards: pile,
      used: written ? used : [...used, id],
      gameId,
      ...(custom && { own }),
    });
    tx.update(roomRef(code), {
      phase: "voting",
      round,
      seq: room.seq + 1,
      card,
      opensAt: now + DEAL_MS,
      deadline: now + DEAL_MS + VOTE_MS,
      updatedAt: now,
    });
    return room.mode;
  });
}

export async function vote(uid: string, code: string, seq: number, value: boolean) {
  const [roomSnap, playerSnap] = await db.getAll(roomRef(code), playersRef(code).doc(uid));
  const room = readRoom(roomSnap!);
  if (playerSnap!.get("status") !== "in") throw notSeated();
  if (room.mode === "solo") throw new GameError("solo", "En esta partida no se vota.");
  if (room.phase !== "voting" || room.seq !== seq || Date.now() > room.deadline + GRACE_MS) {
    throw new GameError("late", "Se terminó el tiempo para esta carta.");
  }
  // One document per player: a full table can vote in the same instant without contention.
  const batch = db.batch();
  batch.set(votesRef(code).doc(uid), { seq, value, expiresAt: room.expiresAt });
  batch.update(playersRef(code).doc(uid), { votedSeq: seq, active: true, missed: 0 });
  await batch.commit();
  if (playerSnap!.get("votedSeq") !== seq) await revealIfEverybodyVoted(code, seq);
}

/** Test mode: votes for a simulated player. */
export async function botVote(uid: string, code: string, seq: number, botUid: string) {
  if (!debugOn()) throw new GameError("debug-only", "Eso solo existe en el modo de prueba.", 403);
  const [room, bot] = await db.getAll(roomRef(code), playersRef(code).doc(botUid));
  requireHost(readRoom(room!), uid);
  if (!bot!.get("bot") || bot!.get("status") !== "in") return;
  await vote(botUid, code, seq, Math.random() < botLean(seq));
}

/** Runs after each vote. Reads are strongly consistent, so at least the last voter sees them all. */
async function revealIfEverybodyVoted(code: string, seq?: number) {
  if (seq === undefined) {
    const room = (await roomRef(code).get()).data() as Room | undefined;
    if (room?.phase !== "voting") return;
    seq = room.seq;
  }
  const [voted, waiting] = await Promise.all([
    playersRef(code).where("votedSeq", "==", seq).count().get(),
    playersRef(code).where("active", "==", true).count().get(),
  ]);
  const count = voted.data().count;
  if (count > 0 && count >= waiting.data().count) await reveal(code, seq);
}

/**
 * Closes the votes of a card, exactly once. Cloud Run may be asleep when the time runs out, so
 * phones ask for it; the server only accepts if the time is really up or everybody voted.
 */
export async function reveal(code: string, seq: number) {
  await db.runTransaction(async (tx) => {
    const room = readRoom(await tx.get(roomRef(code)));
    // alone nobody votes, so nothing is revealed nor counted in the stats
    if (room.mode === "solo" || room.phase !== "voting" || room.seq !== seq) return;
    const [playersSnap, votesSnap] = await Promise.all([
      tx.get(playersRef(code)),
      tx.get(votesRef(code).where("seq", "==", seq)),
    ]);
    const seated = playersSnap.docs.map((d) => d.data() as Player).filter((p) => p.status === "in");
    const votes: Votes = {};
    for (const doc of votesSnap.docs) {
      if (seated.some((p) => p.uid === doc.id)) votes[doc.id] = doc.get("value") as boolean;
    }
    const pending = seated.filter((p) => p.active && !(p.uid in votes));
    const now = Date.now();
    if (pending.length && now < room.deadline + GRACE_MS) return;

    for (const p of pending) {
      const missed = p.missed + 1;
      tx.update(playersRef(code).doc(p.uid), { missed, active: missed < MISSED_TO_AWAY });
    }
    tx.update(roomRef(code), {
      phase: "reveal",
      history: [...room.history, { card: room.card, votes }],
      updatedAt: now,
    });
    // what the players wrote is theirs: it never leaves the room
    if (!isTestCard(room.card!) && room.card!.deckId !== OWN_DECK.id) {
      const people = seated.filter((p) => !p.bot && p.uid in votes);
      countVotes(
        tx,
        room.card!,
        people.map((p) => votes[p.uid]!),
      );
    }
  });
}

/**
 * The room as its players may see it. Travels with the answer to "reveal", because a phone's live
 * connection can stall (iPhones do) and the table must move on anyway.
 */
export async function look(uid: string, code: string): Promise<View> {
  const [roomSnap, playersSnap] = await Promise.all([roomRef(code).get(), playersRef(code).get()]);
  const room: Partial<Stored<Room>> & { createKey?: string } = { ...readRoom(roomSnap) };
  delete room.expiresAt;
  delete room.createKey;
  const players = playersSnap.docs.map((d) => {
    const player: Partial<Stored<Player>> = d.data();
    delete player.expiresAt;
    return player as Player;
  });
  if (!players.some((p) => p.uid === uid && p.status === "in")) return { room: null, players: [] };
  return { room: room as Room, players };
}

/** Back to the lobby with the same people, names and decks. */
export async function restart(uid: string, code: string) {
  await db.runTransaction(async (tx) => {
    const { room, players } = await loadTable(tx, code);
    requireHost(room, uid);
    if (room.phase === "lobby") return;
    const custom = room.mode === "custom"; // the next game needs new cards
    for (const p of players) {
      const ref = playersRef(code).doc(p.uid);
      if (p.status === "left") tx.delete(ref);
      else if (p.status === "in") {
        tx.update(ref, { active: true, missed: 0, votedSeq: 0, ...(custom && { phrases: 0 }) });
      }
      if (custom) tx.delete(phrasesRef(code, p.uid));
    }
    if (custom) tx.update(pileRef(code), { own: {} });
    tx.update(roomRef(code), {
      phase: "lobby",
      round: 0,
      seq: room.seq + 1,
      card: null,
      history: [],
      updatedAt: Date.now(),
    });
  });
}

export async function claimHost(uid: string, code: string) {
  await db.runTransaction(async (tx) => {
    const { room, seated } = await loadTable(tx, code);
    if (!seated.some((p) => p.uid === uid)) throw notSeated();
    if (room.hostUid === uid) return;
    const now = Date.now();
    if (now - room.updatedAt < CLAIM_AFTER_MS) {
      throw new GameError("not-yet", "El anfitrión todavía está jugando.");
    }
    tx.update(roomRef(code), { hostUid: uid, updatedAt: now });
  });
}

export async function endRoom(uid: string, code: string) {
  const room = readRoom(await roomRef(code).get());
  requireHost(room, uid);
  await db.recursiveDelete(roomRef(code));
}
