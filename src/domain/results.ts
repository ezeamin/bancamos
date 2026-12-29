import type { Round, Votes } from "./types";

export type Side = "banco" | "nobanco" | "tie" | "none";

export type Tally = {
  yes: string[];
  no: string[];
  total: number;
  /** Whole percentages that always add up to 100 (0 and 0 when nobody voted). */
  yesPct: number;
  noPct: number;
  winner: Side;
  unanimous: boolean;
};

export function tally(votes: Votes): Tally {
  const uids = Object.keys(votes);
  const yes = uids.filter((u) => votes[u] === true);
  const no = uids.filter((u) => votes[u] === false);
  const total = yes.length + no.length;
  const yesPct = total ? Math.round((yes.length / total) * 100) : 0;
  return {
    yes,
    no,
    total,
    yesPct,
    noPct: total ? 100 - yesPct : 0,
    winner:
      total === 0
        ? "none"
        : yes.length === no.length
          ? "tie"
          : yes.length > no.length
            ? "banco"
            : "nobanco",
    unanimous: total > 1 && (yes.length === 0 || no.length === 0),
  };
}

export type Verdict =
  | "unanimous" // everybody agreed
  | "majority" // you were with the bigger side
  | "minority" // you were with the smaller side
  | "alone" // you against the whole table
  | "tie"
  | "absent" // you did not vote
  | "empty"; // nobody voted

export function verdictFor(uid: string, votes: Votes): Verdict {
  const t = tally(votes);
  if (t.total === 0) return "empty";
  if (!(uid in votes)) return "absent";
  if (t.unanimous) return "unanimous";
  if (t.winner === "tie") return "tie";
  const mine = votes[uid] ? t.yes : t.no;
  if ((t.winner === "banco") === votes[uid]) return "majority";
  return mine.length === 1 && t.total > 2 ? "alone" : "minority";
}

export type Affinity = {
  /** How often the others voted like you, 0-100. null when there is nothing to compare. */
  overall: number | null;
  /** Cards where you were on the bigger side (or in a unanimous table). */
  withMajority: number;
  voted: number;
  /** One entry per player you shared at least one card with, best match first. */
  others: { uid: string; pct: number; same: number; shared: number }[];
};

/**
 * Each player gets a match percentage: cards both voted the same way / cards both voted.
 * The overall one is the average over the other players, so nobody weighs more for voting more.
 */
export function affinityFor(uid: string, history: Round[]): Affinity {
  const pairs = new Map<string, { same: number; shared: number }>();
  let withMajority = 0;
  let voted = 0;
  for (const { votes } of history) {
    const mine = votes[uid];
    if (mine === undefined) continue;
    voted++;
    const verdict = verdictFor(uid, votes);
    if (verdict === "majority" || verdict === "unanimous") withMajority++;
    for (const [other, vote] of Object.entries(votes)) {
      if (other === uid) continue;
      const pair = pairs.get(other) ?? { same: 0, shared: 0 };
      pair.shared++;
      if (vote === mine) pair.same++;
      pairs.set(other, pair);
    }
  }
  const others = [...pairs]
    .map(([other, p]) => ({ uid: other, ...p, pct: Math.round((p.same / p.shared) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.shared - a.shared || a.uid.localeCompare(b.uid));
  const overall = others.length
    ? Math.round((others.reduce((sum, o) => sum + o.same / o.shared, 0) / others.length) * 100)
    : null;
  return { overall, withMajority, voted, others };
}
