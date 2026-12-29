// Rules shared by the page and the server. No browser or network code here, so it can be tested on its own.
import { STATES } from "./states.ts";

/** t headline, s state, o four options, p publisher, u link, d month, l level (E, M or W), j "Fufaji: what he says about it" */
export interface Question { t: string; s: string; o: string[]; p: string; u: string; d: string; l: string; j?: string }
export interface Challenge { round: number; score: number; state: string | null; name: string }
export interface StateRow { state: string; plays: number; points: number }

export const ROUND_SIZE = 5;
export const MIN_PLAYS = 10; // a state needs this many players before it gets a rank
const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const LAUNCH = Date.UTC(2026, 11, 31);

/** Today's date in India, such as "2026-12-31". */
export const indiaDay = (now: number): string => new Date(now + IST).toISOString().slice(0, 10);

/** Everyone in India gets the same first round on the same day. */
export const todaysRound = (now: number, rounds: number): number => {
  const days = Math.floor((Date.parse(indiaDay(now)) - LAUNCH) / DAY);
  return Math.max(days, 0) % rounds;
};

export const cleanName = (raw: string): string =>
  raw.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16).trim();

export const challengeQuery = (c: Challenge): string => {
  const q = new URLSearchParams({ r: String(c.round + 1), s: String(c.score) });
  if (c.state) q.set("st", c.state);
  if (c.name) q.set("n", c.name);
  return "?" + q.toString();
};

/** Reads a challenge link. Anything odd in it is ignored, since anyone can edit a link. */
export const readChallenge = (search: string, rounds: number): Challenge | null => {
  const q = new URLSearchParams(search);
  const round = Number(q.get("r")), score = Number(q.get("s") ?? NaN), st = q.get("st") ?? "";
  if (!Number.isInteger(round) || round < 1 || round > rounds) return null;
  if (!Number.isInteger(score) || score < 0 || score > ROUND_SIZE) return null;
  return { round: round - 1, score, state: st in STATES ? st : null, name: cleanName(q.get("n") ?? "") };
};

/** What a score makes you. A funny title is worth sharing at any score, and it makes a friend ask what they would get. */
const TITLES = ["a Certified NRI", "a Lost Tourist", "a Window Seat Traveller", "a Chai Tapri Expert", "a Walking GPS", "the Sarpanch of India"];
export const titleOf = (score: number): { full: string; name: string; article: string } => {
  const full = TITLES[score], cut = full.indexOf(" ");
  return { full, article: full.slice(0, cut), name: full.slice(cut + 1) };
};

/** The two answers "Ask uncle" removes. Always the same two, so a reload or a new theme doesn't give more away. */
export const uncleRemoves = (q: Question, seed: number): number[] => {
  const wrong = [0, 1, 2, 3].filter((k) => q.o[k] !== q.s);
  wrong.splice(seed % 3, 1);
  return wrong;
};

/** The headline a player shares: the first one that fooled them, or the last one if none did. */
const shared = (qs: Question[], answers: number[]) => {
  const missed = qs.findIndex((q, i) => q.o[answers[i]] !== q.s);
  return { missed: missed >= 0, headline: headlineParts(qs[missed < 0 ? qs.length - 1 : missed].t).map((p) => (p.hidden ? "█████" : p.text)).join("") };
};
/** The message people send. It leads with a headline, so a friend starts guessing before they tap. Low scores stay out of it. */
export const shareText = (opener: string, qs: Question[], answers: number[], link: string): string => {
  const { missed, headline } = shared(qs, answers);
  return `${opener}\n\n"${headline}"\n\nWhich state? ${missed ? "I got it wrong. Your turn:" : "I got it right. Can you?"}\n${link}`.trim();
};
export const shareTitle = (qs: Question[], answers: number[]): string => `Which Indian state? "${shared(qs, answers).headline}"`;
export const shortOpener = (score: number): string => (score >= 3 ? `😎 I got ${score}/5. I'm ${titleOf(score).full}.` : `😭 I'm officially ${titleOf(score).full}.`);

/** "You did better than 64% of players", from how many people got each score. Null until enough people have played. */
export const standing = (score: number, stats: Record<string, number> | null): string | null => {
  if (!stats || stats.plays < 20) return null;
  const counts = [0, 1, 2, 3, 4, 5].map((k) => stats["s" + k] ?? 0), total = counts.reduce((a, b) => a + b, 0) || 1;
  const beat = Math.round((counts.slice(0, score).reduce((a, b) => a + b, 0) / total) * 100);
  return beat >= 25 ? `You did better than ${beat}% of players.` : `Tough round. The average is ${(counts.reduce((a, c, k) => a + c * k, 0) / total).toFixed(1)} out of 5.`;
};

export const average = (r: StateRow): number => (r.plays ? r.points / r.plays : 0);

/** Ranked states first by average score, then the ones still short of players, closest first. */
export const rankStates = (rows: StateRow[]): { ranked: StateRow[]; waiting: StateRow[] } => ({
  ranked: rows.filter((r) => r.plays >= MIN_PLAYS).sort((a, b) => average(b) - average(a) || b.plays - a.plays),
  waiting: rows.filter((r) => r.plays > 0 && r.plays < MIN_PLAYS).sort((a, b) => b.plays - a.plays),
});

/** One line that gives the player a reason to bring someone from their state. */
export const rallyLine = (rows: StateRow[], state: string): string => {
  const name = STATES[state], { ranked } = rankStates(rows);
  const i = ranked.findIndex((r) => r.state === state);
  if (i < 0) {
    const left = MIN_PLAYS - (rows.find((r) => r.state === state)?.plays ?? 0);
    return `${name} needs ${left} more ${left === 1 ? "player" : "players"} to get on the board.`;
  }
  if (i === 0) return ranked.length > 1 ? `${name} is #1. ${STATES[ranked[1].state]} is right behind.` : `${name} is #1. Nobody else has shown up yet.`;
  return `${name} is #${i + 1}, just behind ${STATES[ranked[i - 1].state]}.`;
};

/** Splits "In [[Goa]], a man" into plain and blacked-out parts. */
export const headlineParts = (t: string): { text: string; hidden: boolean }[] =>
  t.split(/(\[\[.*?\]\])/).filter(Boolean).map((p) => (p.startsWith("[[") ? { text: p.slice(2, -2), hidden: true } : { text: p, hidden: false }));

export const isPlay = (b: unknown, rounds: Question[][]): b is { pid: string; r: number; a: number[]; st: string } => {
  const x = b as { pid?: unknown; r?: unknown; a?: unknown; st?: unknown } | null;
  return !!x && typeof x.pid === "string" && /^[0-9a-f-]{36}$/.test(x.pid) && Number.isInteger(x.r) && (x.r as number) >= 0 && (x.r as number) < rounds.length
    && typeof x.st === "string" && Object.hasOwn(STATES, x.st)
    && Array.isArray(x.a) && x.a.length === ROUND_SIZE && x.a.every((n) => Number.isInteger(n) && n >= 0 && n < 4);
};
