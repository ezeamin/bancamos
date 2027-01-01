export type Phase = "lobby" | "voting" | "reveal" | "summary";

export type Card = { id: string; deckId: string; text: string };

/** uid -> true (banco) / false (no banco). Players who did not vote are absent. */
export type Votes = Record<string, boolean>;

/** `author`: only for a card written at the table, and only once its author owns up. */
export type Round = { card: Card; votes: Votes; author?: string };

/**
 * "custom": the players write their own cards before starting.
 * "solo": one person reads the cards, with no lobby, clock, votes or results.
 */
export type Mode = "classic" | "custom" | "solo";

export type Room = {
  code: string;
  hostUid: string;
  phase: Phase;
  /** Absent means classic. */
  mode?: Mode;
  deckIds: string[];
  /** 1..ROUNDS while playing, 0 in the lobby. Skipping a card keeps the number. */
  round: number;
  /** Grows with every card dealt; votes carry it, so a late one can never land on the next card. */
  seq: number;
  card: Card | null;
  /** Server clock, in ms. */
  opensAt: number;
  deadline: number;
  updatedAt: number;
  /** Revealed rounds of the current game only. */
  history: Round[];
};

export type Player = {
  uid: string;
  name: string;
  color: number;
  joinedAt: number;
  status: "in" | "left" | "kicked";
  /** false = away: the table stops waiting for this player until they vote again. */
  active: boolean;
  missed: number;
  votedSeq: number;
  /** How many cards this player wrote for the next game. The texts stay on the server. */
  phrases?: number;
  /** Simulated player. Only in test mode. */
  bot?: boolean;
};
