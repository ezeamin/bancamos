import "server-only";
import { timingSafeEqual } from "node:crypto";
import { ACCESS_TTL_MS } from "@/domain/rules";
import { GameError } from "./errors";
import { db } from "./firebase";

/**
 * The game is not open to the public: creating a room needs the code its owner gave out. It comes
 * from the ACCESS_CODE secret. Without it nobody can create, except on the emulators.
 */
const expected = () =>
  process.env.ACCESS_CODE || (process.env.FIRESTORE_EMULATOR_HOST ? "0000" : "");

const TRIES = 5;
const HOUR = 60 * 60_000;
const FIRST_LOCK_MS = 2 * HOUR;
const NEXT_LOCK_MS = 24 * HOUR;
/** Old mistakes stop counting after this long without a new one. */
const FORGET_MS = 7 * 24 * HOUR;

/** One per device (its guest identity). Phones cannot read or write it. */
type Lock = { fails: number; until: number; at: number; allowedUntil?: number };
const lockRef = (uid: string) => db.collection("locks").doc(uid);

const wait = (ms: number) => {
  const minutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
};
const locked = (left: number) =>
  new GameError(
    "locked",
    `Demasiados intentos fallidos. Este dispositivo va a poder jugar en ${wait(left)}.`,
    423,
  );

const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Refuses a device that is serving a lock. */
export async function requireUnlocked(uid: string) {
  const until = ((await lockRef(uid).get()).get("until") as number | undefined) ?? 0;
  if (until > Date.now()) throw locked(until - Date.now());
}

/** Lets through only a device that entered the code in the last days. */
export async function requireAccess(uid: string) {
  const lock = (await lockRef(uid).get()).data() as Lock | undefined;
  const now = Date.now();
  if (lock && lock.until > now) throw locked(lock.until - now);
  if ((lock?.allowedUntil ?? 0) <= now) {
    throw new GameError("need-code", "Ingresá el código de acceso para crear la sala.", 403);
  }
}

/** Checks the code and, if right, remembers the device. In a transaction, so guesses sent at the same time all count. */
export async function checkAccess(uid: string, pin: string) {
  const code = expected();
  if (!code) throw new GameError("closed", "El juego está cerrado por ahora.", 503);
  const error = await db.runTransaction(async (tx) => {
    const now = Date.now();
    const lock = (await tx.get(lockRef(uid))).data() as Lock | undefined;
    if (lock && lock.until > now) return locked(lock.until - now);
    if (same(pin, code)) {
      const allowedUntil = now + ACCESS_TTL_MS;
      tx.set(lockRef(uid), { fails: 0, at: now, until: 0, allowedUntil } satisfies Lock);
      return null;
    }
    const fails = (lock && now - lock.at < FORGET_MS ? lock.fails : 0) + 1;
    const left = (TRIES - (fails % TRIES)) % TRIES;
    const time = left ? 0 : fails === TRIES ? FIRST_LOCK_MS : NEXT_LOCK_MS;
    tx.set(lockRef(uid), { fails, at: now, until: now + time } satisfies Lock);
    if (time) return locked(time);
    const tries = left === 1 ? "queda 1 intento" : `quedan ${left} intentos`;
    return new GameError("wrong-code", `Código incorrecto. Te ${tries}.`, 403);
  });
  if (error) throw error; // outside the transaction, so that the failed try is saved
}
