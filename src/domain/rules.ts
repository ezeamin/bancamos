export const ROUNDS = 10;
export const VOTE_MS = 10_000;
/** Time for the card to be dealt on screen before the clock starts. */
export const DEAL_MS = 900;
/** Votes sent at the last instant still count when they arrive this late. */
export const GRACE_MS = 700;
export const MAX_PLAYERS = 20;
export const MIN_PLAYERS = 2;
export const MISSED_TO_AWAY = 2;
export const CLAIM_AFTER_MS = 2 * 60_000;
export const ROOM_TTL_MS = 12 * 60 * 60_000;
/** Digits of the code the owner gives out to create rooms. */
export const ACCESS_LENGTH = 4;
/** How long a device can create rooms before it is asked for the code again. */
export const ACCESS_TTL_MS = 5 * 24 * 60 * 60_000;
export const NAME_MAX = 14;
/** Cards each player writes in a custom game. */
export const PHRASES = 2;
export const PHRASE_MAX = 100;

/** No vowels (no accidental words) and no look-alikes. */
export const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXYZ";
export const CODE_LENGTH = 4;

export const normalizeCode = (raw: string) =>
  raw
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, CODE_LENGTH);

export const isCode = (code: string) =>
  code.length === CODE_LENGTH && [...code].every((l) => CODE_LETTERS.includes(l));

export const cleanName = (raw: string) => raw.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);

export const cleanPhrase = (raw: string) => raw.replace(/\s+/g, " ").trim().slice(0, PHRASE_MAX);

/** Two names are the same at the table if they only differ in case or accents. */
export const nameKey = (name: string) =>
  cleanName(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
