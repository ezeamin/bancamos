import { describe, expect, it } from "vitest";
import { affinityFor, tally, verdictFor } from "./results";
import { cleanName, isCode, nameKey, normalizeCode } from "./rules";
import type { Round, Votes } from "./types";

const round = (votes: Votes): Round => ({ card: { id: "x", deckId: "d", text: "t" }, votes });

describe("tally", () => {
  it("adds up to 100 when the split does not divide evenly", () => {
    const t = tally({ a: true, b: true, c: false });
    expect([t.yesPct, t.noPct, t.winner]).toEqual([67, 33, "banco"]);
  });
  it("handles ties, unanimity and an empty table", () => {
    expect(tally({ a: true, b: false }).winner).toBe("tie");
    expect(tally({ a: false, b: false })).toMatchObject({ unanimous: true, noPct: 100, yesPct: 0 });
    expect(tally({})).toMatchObject({ winner: "none", yesPct: 0, noPct: 0, unanimous: false });
  });
  it("does not call a single vote unanimous", () => {
    expect(tally({ a: true }).unanimous).toBe(false);
  });
});

describe("verdictFor", () => {
  const votes = { a: true, b: true, c: true, d: false };
  it("tells majority, alone and absent apart", () => {
    expect(verdictFor("a", votes)).toBe("majority");
    expect(verdictFor("d", votes)).toBe("alone");
    expect(verdictFor("z", votes)).toBe("absent");
  });
  it("is minority when others share the losing side", () => {
    expect(verdictFor("d", { ...votes, e: false })).toBe("minority");
  });
  it("covers tie, unanimous and empty", () => {
    expect(verdictFor("a", { a: true, b: false })).toBe("tie");
    expect(verdictFor("a", { a: true, b: true })).toBe("unanimous");
    expect(verdictFor("a", {})).toBe("empty");
  });
});

describe("affinityFor", () => {
  const history = [
    round({ a: true, b: true, c: false }),
    round({ a: false, b: false, c: false }),
    round({ a: true, c: false }),
    round({ b: true, c: true }),
  ];
  it("compares only the cards both voted", () => {
    const r = affinityFor("a", history);
    expect(r.others).toEqual([
      { uid: "b", same: 2, shared: 2, pct: 100 },
      { uid: "c", same: 1, shared: 3, pct: 33 },
    ]);
    expect(r).toMatchObject({ overall: 67, voted: 3, withMajority: 2 });
  });
  it("is symmetric between two players", () => {
    const ab = affinityFor("a", history).others.find((o) => o.uid === "c")!.pct;
    const ba = affinityFor("c", history).others.find((o) => o.uid === "a")!.pct;
    expect(ab).toBe(ba);
  });
  it("has no percentage for someone who never voted", () => {
    expect(affinityFor("z", history)).toMatchObject({ overall: null, voted: 0, others: [] });
  });
});

describe("codes and names", () => {
  it("normalizes what people type", () => {
    expect(normalizeCode(" qm-tr ")).toBe("QMTR");
    expect(isCode("QMTR")).toBe(true);
    expect(isCode("AMTR")).toBe(false);
    expect(isCode("QMT")).toBe(false);
  });
  it("treats accents and case as the same name", () => {
    expect(nameKey("  José ")).toBe(nameKey("jose"));
    expect(cleanName("a".repeat(40))).toHaveLength(14);
  });
});
