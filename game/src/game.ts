// The game itself: rounds, scoring, sharing and the state table. How it looks lives in src/skins.
import data from "./questions.json";
import { cardPng } from "./card.ts";
import {
  average, challengeQuery, cleanName, headlineParts, MIN_PLAYS, rallyLine, rankStates, readChallenge, ROUND_SIZE, todaysRound,
  type Challenge, type Question, type StateRow,
} from "./logic.ts";
import { STATES } from "./states.ts";

const ROUNDS = data as Question[][];

export interface Ask {
  index: number; round: number; q: Question; last: boolean; dare: Challenge | null;
  headline: HTMLElement;
  /** Records the answer, shows the hidden place in the headline, and says whether it was right. */
  answer: (n: number) => boolean;
  next: () => void;
  /** "Read it on NDTV · Report" */
  source: () => HTMLElement;
  /** "62% of players got this wrong", once enough people have played. */
  fact: () => HTMLElement;
}
export interface Skin {
  name: string;
  /** Draws one headline. Gets the element to draw in, which still holds the previous headline. */
  ask: (a: Ask, app: HTMLElement) => void;
  /** Top of the result page. */
  head: (score: number, versus: string | null) => Node[];
  /** The two lines people share. */
  lines: (score: number, state: string, who: string) => [string, string];
  /** The shareable result as shown on the page. */
  flash: (one: Node, two: Node, score: number, state: string) => Node;
  shout: string;
  card: { svg: (lines: [string, string], score: number, state: string, site: string, fontCss: string) => string; family: string; font: string };
}

let skin: Skin, base = ""; // base is "" for the comic and "/family" for the family chat
const app = document.getElementById("app")!, pips = document.getElementById("pips")!;

// ---------- small helpers ----------

export type Child = Node | string | null | false;
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v as EventListener);
    else if (k in n && k !== "list") (n as unknown as Record<string, unknown>)[k] = v;
    else n.setAttribute(k, String(v));
  }
  n.append(...kids.filter((k): k is Node | string => k !== null && k !== false));
  return n;
};

const store = {
  get<T>(key: string, or: T): T { try { return JSON.parse(localStorage.getItem("gts:" + base + key) ?? "") as T; } catch { return or; } },
  set(key: string, value: unknown) { try { localStorage.setItem("gts:" + base + key, JSON.stringify(value)); } catch { /* private mode: play on */ } },
};

const uuid = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
  (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));
let pid = "";

const call = async <T>(path: string, body?: unknown): Promise<T | null> => {
  try {
    const r = await fetch(path, { signal: AbortSignal.timeout(6000), ...(body ? { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" }, keepalive: true } : {}) });
    return r.ok ? ((r.status === 204 ? {} : await r.json()) as T) : null;
  } catch { return null; }
};

// Mindcase counts a user from these two calls. They wait for its script, so a quick or returning player is never missed.
const badgeKey = import.meta.env.VITE_BADGE_KEY as string | undefined;
const badgeReady = new Promise<void>((done) => { if (badgeKey) document.head.append(el("script", { src: "https://api.mindcase.co/badge.js", "data-key": badgeKey, defer: true, onload: () => done() })); });
let started = false;
const badge = (what: "start" | "finish") => void badgeReady.then(() => (window as unknown as { mindcase?: Record<string, (() => void) | undefined> }).mindcase?.[what]?.());
const badgeStart = () => { if (!started) { started = true; badge("start"); } };

// ---------- game state ----------

interface Play { pid: string; r: number; a: number[]; st: string }
interface StartInfo { region: string | null; table: StateRow[]; stats: (Record<string, number> & { plays: number }) | null }
interface Saved { counted: boolean; score: number; table: StateRow[] }

let challenge = readChallenge(location.search, ROUNDS.length);
let replayed = false; // showing a round this person finished earlier, so nothing is counted again
let round = 0, answers: number[] = [], info: Promise<StartInfo | null>, table: StateRow[] = [], guess: string | null = null;

const seen = (): number[] => store.get<number[]>("seen", []);
const nextRound = (): number | null => {
  const done = new Set(seen()), today = todaysRound(Date.now(), ROUNDS.length);
  for (let i = 0; i < ROUNDS.length; i++) { const r = (today + i) % ROUNDS.length; if (!done.has(r)) return r; }
  return null;
};
const correct = (i: number) => ROUNDS[round][i].o[answers[i]] === ROUNDS[round][i].s;
const score = () => answers.filter((_, i) => correct(i)).length;

const drawPips = () => pips.replaceChildren(...Array.from({ length: ROUND_SIZE }, (_, i) =>
  el("li", { className: i >= answers.length ? (i === answers.length ? "now" : "") : correct(i) ? "yes" : "no" })));

const show = (...kids: Child[]) => { app.replaceChildren(...kids.filter((k): k is Node | string => !!k)); scrollTo(0, 0); };

const load = (r: number) => {
  round = r;
  info = call<StartInfo>("/api/start?r=" + r).then((d) => { if (d) { table = d.table; guess = d.region; } return d; });
};
const begin = (r: number) => { answers = []; replayed = false; load(r); question(); };
/** Where the player is, kept until they see their score. If they leave to read the news, they come back to the same spot. */
const spot = () => store.get<{ r: number; a: number[] } | null>("spot", null);

// ---------- playing ----------

const question = () => {
  const i = answers.length, q = ROUNDS[round][i], last = i === ROUND_SIZE - 1;
  drawPips();
  const hidden = headlineParts(q.t).filter((p) => p.hidden);
  const headline = el("h1", { className: "headline" }, ...headlineParts(q.t).map((p) =>
    p.hidden ? el("span", { className: "bar" }, el("span", { className: "sr" }, "blacked out")) : p.text));
  skin.ask({
    index: i, round, q, last, headline,
    dare: challenge && round === challenge.round && i === 0 ? challenge : null,
    answer: (n) => {
      if (answers.length !== i) return correct(i);
      badgeStart();
      answers.push(n);
      store.set("spot", { r: round, a: answers });
      drawPips();
      navigator.vibrate?.(correct(i) ? 20 : [30, 40, 30]);
      headline.querySelectorAll(".bar").forEach((b, k) => b.replaceWith(el("mark", {}, hidden[k].text)));
      if (last) { store.set("seen", [...new Set([...seen(), round])]); store.set("round" + round, answers); }
      return correct(i);
    },
    next: () => { if (answers.length === i + 1) (last ? result : question)(); },
    source: () => el("p", { className: "source" }, el("a", { href: q.u, target: "_blank", rel: "noopener" }, `Read it on ${q.p} ↗`), reportButton(round, i)),
    fact: () => {
      const p = el("p", { className: "fact" });
      void info.then((d) => { if (d?.stats && d.stats.plays >= 20) p.textContent = `${Math.round((1 - d.stats["q" + i] / d.stats.plays) * 100)}% of players got this wrong.`; });
      return p;
    },
  }, app);
};

/** The usual screen: a card with the headline, four buttons, then the verdict. Most designs only change the parts. */
export interface Classic {
  frame: (headline: HTMLElement, a: Ask) => Node;
  prompt: string;
  right: (state: string, a: Ask) => string; wrong: (state: string, a: Ask) => string;
  next: string; last: string;
  after?: (ok: boolean, a: Ask, app: HTMLElement) => void;
}
export const classic = (c: Classic) => (a: Ask, app: HTMLElement) => {
  const after = el("div", { className: "after", "aria-live": "polite" });
  const buttons = a.q.o.map((code, n) => el("button", { type: "button", className: "option", onclick: () => pick(n) }, STATES[code]));
  const pick = (n: number) => {
    const ok = a.answer(n);
    buttons.forEach((b, k) => { b.disabled = true; if (a.q.o[k] === a.q.s) b.classList.add("right"); else if (k === n) b.classList.add("wrong"); });
    const next = el("button", { type: "button", className: "primary", onclick: a.next }, a.last ? c.last : c.next);
    after.replaceChildren(el("p", { className: "verdict " + (ok ? "good" : "bad") }, (ok ? c.right : c.wrong)(STATES[a.q.s], a)), a.fact(), next, a.source());
    next.focus({ preventScroll: true });
    c.after?.(ok, a, app);
  };
  app.replaceChildren(...(a.dare ? [dareLine(a.dare)] : []), c.frame(a.headline, a), el("p", { className: "prompt" }, c.prompt), el("div", { className: "options" }, ...buttons), after);
  scrollTo(0, 0);
};
export const dareLine = (d: Challenge) => el("p", { className: "dare" }, el("strong", {}, `${d.name || "Your friend"} got ${d.score}/5`),
  d.state ? ` for ${STATES[d.state]}. ` : ". ", "Same five headlines. Beat it.");

const reportButton = (r: number, q: number) => {
  const b = el("button", { type: "button", className: "link", onclick: () => { b.disabled = true; b.textContent = "Thanks, we'll check it"; void call("/api/report", { r, q }); } }, "Report a mistake");
  return b;
};

// ---------- result ----------

const result = () => {
  if (!replayed) { badgeStart(); badge("finish"); }
  store.set("spot", null);
  drawPips();
  const n = score(), mine = store.get<string | null>("state", null);
  const versus = !challenge || challenge.round !== round ? null : (n > challenge.score ? `You beat ${challenge.name || "your friend"}, ${n} to ${challenge.score}.`
    : n < challenge.score ? `${challenge.name || "Your friend"} beat you, ${challenge.score} to ${n}.` : `You tied with ${challenge.name || "your friend"} at ${n}.`);
  const body = el("div", {});
  show(...skin.head(n, versus), body);
  if (mine && mine in STATES) void count(mine, body); else void pickState(body);
};

const pickState = async (body: HTMLElement) => {
  const select = el("select", { "aria-label": "Your state" }, el("option", { value: "" }, "Choose your state"),
    ...Object.entries(STATES).sort((a, b) => a[1].localeCompare(b[1])).map(([c, s]) => el("option", { value: c }, s)));
  const go = el("button", { type: "button", className: "primary", disabled: true, onclick: () => { store.set("state", select.value); void count(select.value, body); } }, "Add my points");
  const update = () => { go.disabled = !select.value; go.textContent = select.value ? `Add my points to ${STATES[select.value]}` : "Add my points"; };
  select.addEventListener("change", update);
  body.replaceChildren(el("section", { className: "panel" }, el("h2", {}, "Which state are you playing for?"), select, go));
  await info;
  const likely = guess ?? null;
  if (likely && !select.value) { select.value = likely; update(); }
};

const send = async (p: Play): Promise<Saved | null> => {
  const d = await call<Saved>("/api/score", p);
  if (d) { table = d.table; store.set("waiting", null); } else store.set("waiting", p);
  return d;
};

const count = async (st: string, body: HTMLElement) => {
  const n = score(), flash1 = el("span", {}), flash2 = el("span", {});
  const name = el("input", { type: "text", maxLength: 16, placeholder: "Your name (optional)", autocomplete: "given-name", value: store.get("name", ""), "aria-label": "Your name" });
  const who = () => cleanName(name.value);
  const link = () => `${location.origin}${base || `/s/${n}-${st}`}/${challengeQuery({ round, score: n, state: st, name: who() })}`;
  const squares = answers.map((_, i) => (correct(i) ? "🟩" : "🟥")).join("");
  const draw = () => {
    [flash1.textContent, flash2.textContent] = skin.lines(n, STATES[st], who());
    history.replaceState(null, "", link());
    store.set("mine", location.search); // the address bar now holds the challenge, so the browser's own share button works too
    // WhatsApp's short wa.me link breaks emoji, this longer address doesn't.
    whatsapp.href = "https://api.whatsapp.com/send?text=" + encodeURIComponent(message());
  };
  name.addEventListener("input", () => { store.set("name", who()); draw(); });
  const message = () => `${skin.shout} ${skin.lines(n, STATES[st], who()).join(". ")}\n${squares}\n\nReal Indian headlines, guess the state. Same five for you:\n${link()}`;
  const whatsapp = el("a", { className: "whatsapp", target: "_blank", rel: "noopener" }, "Challenge on WhatsApp");
  const say = el("p", { className: "note", "aria-live": "polite" });
  const copy = async () => { try { await navigator.clipboard.writeText(message()); say.textContent = "Copied. Paste it anywhere."; } catch { prompt("Copy this:", link()); } };
  const picture = async () => {
    say.textContent = "Making your picture…";
    try {
      const file = new File([await cardPng((css) => skin.card.svg(skin.lines(n, STATES[st], who()), n, st, location.host.toUpperCase(), css), skin.card.family, skin.card.font)], "guess-the-state.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: message() });
      else { const a = el("a", { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      say.textContent = "";
    } catch (e) { say.textContent = (e as Error).name === "AbortError" ? "" : "That didn't work on this phone. Take a screenshot instead."; }
  };
  const board = el("section", { className: "panel board" });
  const more = nextRound();
  draw();
  body.replaceChildren(
    skin.flash(flash1, flash2, n, st),
    el("section", { className: "share" }, name,
      whatsapp,
      el("div", { className: "pair" }, el("button", { type: "button", onclick: copy }, "Copy challenge"), el("button", { type: "button", onclick: picture }, "Get picture")), say),
    board,
    more === null ? el("p", { className: "note" }, "You've played every headline. New ones are coming, so check back tomorrow.")
      : el("button", { type: "button", className: "primary", onclick: () => begin(more) }, "Play five more"),
  );
  drawBoard(board, st, null);
  await info;
  if (replayed) return drawBoard(board, st, null);
  const saved = await send({ pid, r: round, a: answers, st });
  drawBoard(board, st, saved ? (saved.counted ? "Your points are in." : "Only your first game each day counts for your state.") : "The state table is resting. Your score is saved on this phone and will be added next time.");
};

const drawBoard = (board: HTMLElement, st: string, status: string | null) => {
  const { ranked, waiting } = rankStates(table), at = ranked.findIndex((r) => r.state === st);
  const rows = ranked.slice(0, 5).map((r, i) => [r, i] as const);
  if (at >= 5) rows.push([ranked[at], at]);
  board.replaceChildren(
    el("h2", {}, "State table"),
    el("p", { className: "rally" }, rallyLine(table, st)),
    rows.length > 0 && el("ol", { className: "table" }, ...rows.map(([r, i]) => el("li", { className: r.state === st ? "me" : "" },
      el("b", {}, String(i + 1)), el("span", {}, STATES[r.state]), el("small", {}, `${r.plays.toLocaleString("en-IN")} players`), el("strong", {}, average(r).toFixed(1))))) || "",
    waiting.length > 0 && el("p", { className: "note" }, `Almost there: ${waiting.slice(0, 3).map((r) => `${STATES[r.state]} (${r.plays} of ${MIN_PLAYS})`).join(", ")}`) || "",
    status ? el("p", { className: "note" }, status) : "",
    el("button", { type: "button", className: "link", onclick: () => { store.set("state", null); result(); } }, "Change my state"),
  );
};

// ---------- go ----------

export const startGame = (s: Skin, path: string) => {
  skin = s; base = path;
  pid = store.get("pid", "") || uuid();
  store.set("pid", pid);

  const waiting = store.get<Play | null>("waiting", null);
  if (waiting) void send(waiting);

  const left = spot();
  const own = !!challenge && store.get("mine", "") === location.search; // reopening your own link is not a challenge
  const before = challenge ? store.get<number[] | null>("round" + challenge.round, null) : null;
  const first = challenge && !before ? challenge.round : nextRound();
  if (left?.a.length && ROUNDS[left.r] && (!challenge || own || challenge.round === left.r)) {
    if (own) challenge = null;
    answers = left.a; load(left.r);
    if (answers.length < ROUND_SIZE) question(); else result();
  } else if (challenge && before) {
    answers = before; replayed = true; load(challenge.round);
    if (own) challenge = null;
    result();
  } else if (first !== null) begin(first);
  else {
    answers = []; drawPips();
    show(el("section", { className: "score" }, el("p", { className: "big" }, "Done!"), el("p", {}, "You've played every headline. New ones are coming, so check back tomorrow.")),
      el("button", { type: "button", className: "primary", onclick: () => { store.set("seen", []); begin(nextRound()!); } }, "Start again"));
  }
};
