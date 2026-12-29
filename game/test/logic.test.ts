import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as L from "../src/logic.ts";
import { STATES, stateFromRegion } from "../src/states.ts";

const rounds: L.Question[][] = JSON.parse(readFileSync(new URL("../src/questions.json", import.meta.url), "utf8"));

test("every question is playable", () => {
  const seen = new Set<string>();
  for (const r of rounds) {
    assert.equal(r.length, 5);
    assert.equal(new Set(r.map((q) => q.s)).size, 5, "five different states in a round");
    for (const q of r) {
      assert.equal(new Set(q.o).size, 4, q.t);
      assert.ok(q.o.includes(q.s) && q.o.every((c) => c in STATES), q.t);
      assert.match(q.u, /^https?:\/\/(?!www\.google)/, q.t);
      const shown = L.headlineParts(q.t).filter((p) => !p.hidden).map((p) => p.text).join(" ");
      assert.ok(!shown.includes(STATES[q.s]), "answer is visible: " + q.t);
      assert.ok(!seen.has(q.t), "repeated: " + q.t); seen.add(q.t);
    }
  }
});
test("rounds open with something guessable and jokes don't give the state away", () => {
  for (const [i, r] of rounds.entries()) {
    assert.ok(r.filter((q) => q.l !== "W").length >= 3, `round ${i + 1} is too hard`);
    for (const q of r) if (q.j) assert.ok(!q.j.includes(STATES[q.s]), q.j);
  }
  assert.ok(rounds[0].every((q) => q.j), "round 1 has a joke for every headline");
});
test("uncle removes two wrong answers and never the right one", () => {
  for (const q of rounds.flat()) for (const seed of [0, 1, 2]) {
    const gone = L.uncleRemoves(q, seed);
    assert.equal(new Set(gone).size, 2); assert.ok(gone.every((k) => q.o[k] !== q.s));
    assert.deepEqual(gone, L.uncleRemoves(q, seed));
  }
});
test("the shared message never gives an answer or a low score away", () => {
  for (const r of rounds) {
    const right = r.map((q) => q.o.indexOf(q.s)), wrong = right.map((k) => (k + 1) % 4);
    const bad = L.shareText("Hi.", r, wrong, "LINK"), good = L.shareText("Hi.", r, right, "LINK");
    assert.match(bad, /I got it wrong/); assert.match(good, /Can you\?/);
    for (const [m, q] of [[bad, r[0]], [good, r[4]]] as const) {
      assert.ok(!m.includes("[[") && !m.includes(STATES[q.s]), m);
      for (const p of L.headlineParts(q.t)) if (p.hidden) assert.ok(!m.includes(p.text), m);
    }
  }
});
test("every post fits on X", () => {
  // X counts any link as 23 letters and each emoji or block as 2.
  const size = (m: string) => [...m.replace("LINK", "x".repeat(23))].reduce((n, c) => n + (c.codePointAt(0)! > 0x10ff && !/[‘’“”–—]/.test(c) ? 2 : 1), 0);
  for (const r of rounds) for (let i = 0; i < 5; i++) for (const score of [0, 1, 2, 3, 4]) {
    const answers = r.map((q, k) => (q.o.indexOf(q.s) + (k === i ? 1 : 0)) % 4), post = L.shareText(L.shortOpener(score), r, answers, "LINK");
    assert.ok(size(post) <= 280, `${size(post)}: ${post}`);
  }
});
test("standing needs twenty players and stays kind to low scores", () => {
  const stats = { plays: 100, s0: 10, s1: 20, s2: 30, s3: 25, s4: 10, s5: 5 };
  assert.equal(L.standing(3, stats), "You did better than 60% of players.");
  assert.match(L.standing(0, stats)!, /average is 2\.2/);
  assert.equal(L.standing(3, { ...stats, plays: 19 }), null); assert.equal(L.standing(3, null), null);
});
test("the day changes at midnight in India", () => {
  assert.equal(L.indiaDay(Date.parse("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(L.indiaDay(Date.parse("2026-12-31T18:30:00Z")), "2027-01-01");
  assert.equal(L.todaysRound(Date.parse("2026-12-29T06:00:00Z"), 15), 0);
  assert.equal(L.todaysRound(Date.parse("2027-01-01T06:00:00Z"), 15), 1);
  assert.equal(L.todaysRound(Date.parse("2027-01-15T06:00:00Z"), 15), 0);
});
test("challenge links survive a round trip and ignore junk", () => {
  const c = { round: 3, score: 0, state: "KL", name: "Arun" };
  assert.deepEqual(L.readChallenge(L.challengeQuery(c), 15), c);
  for (const bad of ["", "?r=99&s=3", "?r=1", "?r=1&s=9", "?r=1.5&s=2", "?r=x&s=2"]) assert.equal(L.readChallenge(bad, 15), null, bad);
  const odd = L.readChallenge("?r=1&s=2&st=constructor&n=%3Cimg%20src%3Dx%3E" + "a".repeat(50), 15)!;
  assert.equal(odd.name.includes("<"), false); assert.ok(odd.name.length <= 16);
});
test("names keep Indian scripts", () => assert.equal(L.cleanName("  अरुण  रावत! "), "अरुण रावत"));
test("small states need ten players, then the best average leads", () => {
  const rows = [{ state: "UP", plays: 500, points: 1500 }, { state: "GA", plays: 10, points: 40 }, { state: "SK", plays: 3, points: 15 }];
  const { ranked, waiting } = L.rankStates(rows);
  assert.deepEqual(ranked.map((r) => r.state), ["GA", "UP"]); assert.deepEqual(waiting.map((r) => r.state), ["SK"]);
  assert.match(L.rallyLine(rows, "SK"), /7 more players/); assert.match(L.rallyLine(rows, "UP"), /#2, just behind Goa/); assert.match(L.rallyLine([], "KL"), /10 more/);
});
test("the server refuses made-up plays", () => {
  const ok = { pid: "123e4567-e89b-12d3-a456-426614174000", r: 0, a: [0, 1, 2, 3, 0], st: "KL" };
  assert.ok(L.isPlay(ok, rounds));
  for (const bad of [null, {}, { ...ok, pid: "x" }, { ...ok, r: 99 }, { ...ok, a: [0, 1] }, { ...ok, a: [0, 1, 2, 3, 9] }, { ...ok, st: "XX" }, { ...ok, st: "toString" }]) assert.ok(!L.isPlay(bad, rounds));
});
test("region codes map to states", () => {
  assert.equal(stateFromRegion("IN", "OR"), "OD"); assert.equal(stateFromRegion("IN", "KL"), "KL"); assert.equal(stateFromRegion("US", "KL"), null);
});
