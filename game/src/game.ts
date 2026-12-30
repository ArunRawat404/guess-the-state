// The game itself: rounds, scoring, challenges, sharing and the state table. How it looks lives in src/skins.
import data from "./questions.json";
import { cardPng } from "./card.ts";
import {
  average, challengeQuery, cleanName, headlineParts, MIN_PLAYS, rallyLine, rankStates, readChallenge, ROUND_SIZE, shareText, shareTitle, shortOpener, standing, todaysRound, uncleRemoves,
  type Question, type StateRow,
} from "./logic.ts";
import { STATES } from "./states.ts";

const ROUNDS = data as Question[][];

export interface Ask {
  index: number; round: number; q: Question; last: boolean;
  /** Set when this headline was already answered, because the player just changed the theme. Draw it finished. */
  picked: number | null;
  /** The headlines already answered in this round, for designs that keep them on screen. */
  past: { q: Question; n: number; ok: boolean; headline: HTMLElement }[];
  headline: HTMLElement;
  /** Records the answer, shows the hidden place in the headline, and says whether it was right. */
  answer: (n: number) => boolean;
  next: () => void;
  /** The publisher's link and the report button. */
  source: () => HTMLElement;
  /** "62% of players got this wrong", once enough people have played. */
  fact: () => HTMLElement;
  /** A button that takes away two wrong answers, once per round. Null when it has been used on another headline. */
  help: (buttons: HTMLButtonElement[], label: string, then: () => void) => HTMLButtonElement | null;
}
export interface Result { score: number; code: string; state: string; who: string }
/** The screen a challenge link opens. */
export interface Invite { who: string; title: string; line: string; small: string; note: string | null; buttons: HTMLElement[] }
export interface Skin {
  name: string;
  /** Draws one headline. Gets the element to draw in, which still holds the previous headline. */
  ask: (a: Ask, app: HTMLElement) => void;
  /** Top of the result page. */
  head: (score: number, versus: string | null) => Node[];
  /** The shareable result as shown on the page. */
  flash: (r: Result) => Node;
  /** First line of the message people send. */
  opener: (score: number) => string;
  card: { svg: (r: Result, site: string, fontCss: string) => string; family: string; font: string };
  invite: (i: Invite, app: HTMLElement) => void;
  /** What sits in the top left corner, if not the plain name of the game. */
  brand?: () => Node[];
  /** What stands next to the game on wide screens. */
  beside?: () => Node[];
}
export type Theme = "comic" | "family";
export interface Setup {
  skin: Skin; theme: Theme;
  fromLink: boolean;
  load: (t: Theme) => Promise<Skin>;
  icon: Record<Theme, string>; label: Record<Theme, string>;
}

let skin: Skin, theme: Theme = "comic", fromLink = false;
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
/** Scrolls to the top or the end. On big screens the game sits in a frame with its own scroll, so both are moved. */
export const scrollPage = (to: "top" | "end", smooth = false) => {
  for (const box of [document.documentElement, document.body]) box.scrollTo({ top: to === "top" ? 0 : box.scrollHeight, behavior: smooth ? "smooth" : "instant" });
};
export const month = (d: string) => new Date(d + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

export const store = {
  get<T>(key: string, or: T): T { try { return JSON.parse(localStorage.getItem("gts:" + key) ?? "") as T; } catch { return or; } },
  set(key: string, value: unknown) { try { localStorage.setItem("gts:" + key, JSON.stringify(value)); } catch { /* private mode: play on */ } },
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
const badge = (what: "start" | "finish") => void badgeReady.then(() => (window as unknown as { mindcase?: Record<string, (() => void) | undefined> }).mindcase?.[what]?.());
// Sometimes the badge opens a "Verify you are human" box, 300 by 106. The page makes room, so it never covers an answer.
const clearOfBox = (e: Element | null) => { if (document.documentElement.classList.contains("checking")) e?.scrollIntoView({ block: "nearest" }); };
addEventListener("message", (e) => {
  if (e.origin !== "https://api.mindcase.co" || e.data?.mindcase !== "size") return;
  document.documentElement.classList.toggle("checking", e.data.h > 40);
  if (document.querySelector(".tray")) scrollPage("end"); // keeps the newest headline above the taller tray
  else clearOfBox(document.querySelector(".after .primary") ?? document.querySelector(".options"));
});

/** Counts how many people start, finish and share in each theme, so we can tell which one works. No personal data. */
const noted = new Set<string>();
const note = (what: "start" | "finish" | "share" | "switch") => {
  if (noted.has(what)) return;
  noted.add(what);
  void call("/api/count", { e: what, t: theme, link: fromLink });
};
const started = () => { if (!noted.has("begun")) { noted.add("begun"); badge("start"); note("start"); } };

// ---------- game state ----------

interface Play { pid: string; r: number; a: number[]; st: string }
interface StartInfo { region: string | null; table: StateRow[]; stats: (Record<string, number> & { plays: number }) | null }
interface Saved { counted: boolean; score: number; table: StateRow[] }
/** Where the player is, kept until their score is counted. "h" is the headline they used uncle's help on. */
interface Spot { r: number; a: number[]; h: number | null }

let challenge = readChallenge(location.search, ROUNDS.length);
let replayed = false; // showing a round this person finished earlier, so nothing is counted again
let round = 0, answers: number[] = [], helped: number | null = null, sent: Promise<Saved | null> | null = null;
let info: Promise<StartInfo | null>, table: StateRow[] = [], guess: string | null = null;
let redraw = () => {}; // draws the current screen again, after the theme changes

const seen = (): number[] => store.get<number[]>("seen", []);
const nextRound = (): number | null => {
  const done = new Set(seen()), today = todaysRound(Date.now(), ROUNDS.length);
  for (let i = 0; i < ROUNDS.length; i++) { const r = (today + i) % ROUNDS.length; if (!done.has(r)) return r; }
  return null;
};
const played = (r: number) => store.get<number[] | null>("round" + r, null);
const keepSpot = () => store.set("spot", { r: round, a: answers, h: helped } satisfies Spot);
const correct = (i: number) => ROUNDS[round][i].o[answers[i]] === ROUNDS[round][i].s;
const score = () => answers.filter((_, i) => correct(i)).length;

const drawPips = () => pips.replaceChildren(...Array.from({ length: ROUND_SIZE }, (_, i) =>
  el("li", { className: i >= answers.length ? (i === answers.length ? "now" : "") : correct(i) ? "yes" : "no" })));
const show = (...kids: Child[]) => { app.replaceChildren(...kids.filter((k): k is Node | string => !!k)); scrollPage("top"); };

const load = (r: number, a: number[] = [], h: number | null = null) => {
  round = r; answers = a; helped = h; replayed = false; sent = null;
  info = call<StartInfo>("/api/start?r=" + r).then((d) => { if (d) { table = d.table; guess = d.region; } return d; });
  app.replaceChildren();
};
const begin = (r: number) => { load(r); keepSpot(); question(0); };
/** Picks up an unfinished round, or starts the next new one. */
const playOn = () => {
  const left = store.get<Spot | null>("spot", null);
  if (challenge && left?.r !== challenge.round) challenge = null;
  if (left && ROUNDS[left.r]) {
    load(left.r, left.a, left.h ?? null);
    if (answers.length < ROUND_SIZE) question(answers.length); else finish();
    return;
  }
  const r = nextRound();
  if (r === null) allDone(); else begin(r);
};

// ---------- a challenge from a friend ----------

const versusLine = (n: number): string | null => {
  if (!challenge || challenge.round !== round) return null;
  const who = challenge.name || "your friend", Who = challenge.name || "Your friend";
  return n > challenge.score ? `You beat ${who}, ${n} to ${challenge.score}.` : n < challenge.score ? `${Who} beat you, ${challenge.score} to ${n}.` : `You tied with ${who} at ${n}.`;
};

const invite = (own: boolean) => {
  redraw = () => invite(own);
  const c = challenge!, who = c.name || "Your friend", before = played(c.round);
  pips.replaceChildren();
  const big = (text: string, onclick: () => void) => el("button", { type: "button", className: "primary", onclick }, text);
  const again = () => el("button", { type: "button", className: "link", onclick: () => { load(c.round, played(c.round)!); replayed = true; if (own) challenge = null; result(); } }, "See my result");
  const page: Invite = {
    who, title: `${who} challenges you`,
    // A low score isn't given away. The friend finds out only if they play.
    line: c.score >= 3 ? `${who} got ${c.score} out of 5. Can you beat that?` : `${who} found these tough. Can you do better?`,
    small: "Five real, crazy Indian headlines. Guess the state. Takes a minute.",
    note: null, buttons: [big("Accept the challenge", () => begin(c.round))],
  };
  if (own) {
    page.note = "This is your own link. Friends see this screen and play the same five.";
    page.buttons = [big("Play five new ones", playOn), again()];
  } else if (before) {
    load(c.round, before); replayed = true;
    page.line = versusLine(score())!;
    page.small = "You've already played these five.";
    page.buttons = [big("Play five new ones", playOn), again()];
  }
  scrollPage("top");
  skin.invite(page, app);
};
// ---------- playing ----------

const headlineOf = (q: Question, shown: boolean) => el(shown ? "h2" : "h1", { className: "headline" }, ...headlineParts(q.t).map((p) =>
  !p.hidden ? p.text : shown ? el("mark", {}, p.text) : el("span", { className: "bar" }, el("span", { className: "sr" }, "blacked out"))));

const question = (i: number) => {
  redraw = () => question(i);
  const q = ROUNDS[round][i], last = i === ROUND_SIZE - 1;
  drawPips();
  const hidden = headlineParts(q.t).filter((p) => p.hidden), headline = headlineOf(q, false);
  skin.ask({
    index: i, round, q, last, headline, picked: answers[i] ?? null,
    past: answers.slice(0, i).map((n, k) => ({ q: ROUNDS[round][k], n, ok: correct(k), headline: headlineOf(ROUNDS[round][k], true) })),
    answer: (n) => {
      if (answers.length === i) {
        started();
        answers.push(n);
        keepSpot();
        drawPips();
        navigator.vibrate?.(correct(i) ? 20 : [30, 40, 30]);
        if (last) { store.set("seen", [...new Set([...seen(), round])]); store.set("round" + round, answers); }
      }
      headline.querySelectorAll(".bar").forEach((b, k) => b.replaceWith(el("mark", {}, hidden[k].text)));
      return correct(i);
    },
    next: () => { if (answers.length === i + 1) { if (last) finish(); else question(i + 1); } },
    source: () => el("p", { className: "source" }, el("a", { href: q.u, target: "_blank", rel: "noopener" }, `Read it on ${q.p} ↗`), reportButton(round, i)),
    fact: () => {
      const p = el("p", { className: "fact" });
      void info.then((d) => { if (d?.stats && d.stats.plays >= 20) p.textContent = `${Math.round((1 - d.stats["q" + i] / d.stats.plays) * 100)}% of players got this wrong.`; });
      return p;
    },
    help: (buttons, label, then) => {
      if (helped !== null && helped !== i) return null;
      const b = el("button", { type: "button", className: "help" }, label);
      const cut = () => { b.disabled = true; for (const k of uncleRemoves(q, round + i)) { buttons[k].disabled = true; buttons[k].classList.add("gone"); } then(); };
      b.onclick = () => { helped = i; keepSpot(); cut(); };
      if (helped === i) queueMicrotask(() => { if (answers.length === i) cut(); else b.disabled = true; });
      return b;
    },
  }, app);
};

/** The comic's screen: a card with the headline, four buttons, then the verdict. */
export interface Classic {
  frame: (headline: HTMLElement, a: Ask) => Node;
  prompt: string;
  right: (state: string, a: Ask) => string; wrong: (state: string, a: Ask) => string;
  next: string; last: string;
  after?: (ok: boolean, a: Ask, app: HTMLElement) => void;
  helped?: (app: HTMLElement) => void;
}
export const classic = (c: Classic) => (a: Ask, app: HTMLElement) => {
  const after = el("div", { className: "after", "aria-live": "polite" });
  const buttons = a.q.o.map((code, n) => el("button", { type: "button", className: "option", onclick: () => pick(n) }, STATES[code]));
  const row = el("div", { className: "prompt-row" }, el("p", { className: "prompt" }, c.prompt), a.help(buttons, "Ask uncle", () => c.helped?.(app)));
  const pick = (n: number) => {
    const ok = a.answer(n);
    buttons.forEach((b, k) => { b.disabled = true; if (a.q.o[k] === a.q.s) b.classList.add("right"); else if (k === n) b.classList.add("wrong"); });
    row.remove();
    const next = el("button", { type: "button", className: "primary", onclick: a.next }, a.last ? c.last : c.next);
    after.replaceChildren(el("p", { className: "verdict " + (ok ? "good" : "bad") }, (ok ? c.right : c.wrong)(STATES[a.q.s], a)), a.fact(), next, a.source());
    next.focus({ preventScroll: true });
    clearOfBox(next);
    c.after?.(ok, a, app);
  };
  app.replaceChildren(c.frame(a.headline, a), row, el("div", { className: "options" }, ...buttons), after);
  scrollPage("top"); clearOfBox(app.querySelector(".options"));
  if (a.picked !== null) pick(a.picked);
};

const reportButton = (r: number, q: number) => {
  const b = el("button", { type: "button", className: "link", onclick: () => { b.disabled = true; b.textContent = "Thanks, we'll check it"; void call("/api/report", { r, q }); } }, "Report a mistake");
  return b;
};

// ---------- result ----------

const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const PLACE_ICONS: Record<string, string> = {
  X: icon('<path d="M18.900 1.150h3.680l-8.040 9.190L24 22.850h-7.410l-5.800-7.590-6.640 7.590H.470l8.600-9.830L0 1.150h7.590l5.250 6.940zM17.610 20.640h2.040L6.490 3.240H4.300z"/>'),
  Telegram: icon('<path d="M22 4.200 18.800 19.300c-.2 1-.9 1.300-1.800.8l-4.900-3.600-2.400 2.300c-.3.300-.5.500-1 .5l.4-5 9.100-8.200c.4-.4-.1-.6-.6-.2L6.300 13 1.500 11.500c-1-.3-1-1 .2-1.500L20.500 2.800c.9-.3 1.700.2 1.500 1.400z"/>'),
  Reddit: icon('<path fill-rule="evenodd" d="M13.300 7.600 14.200 3.900l2.900.7a1.900 1.900 0 1 0 .3-1.300L13.600 2.400a.7.700 0 0 0-.9.500L11.600 7.600C8.800 7.700 6.300 8.500 4.500 9.800a2.500 2.500 0 1 0-2.700 4.100C2 18 6.400 21.300 12 21.300S22 18 22.200 13.900a2.500 2.500 0 1 0-2.700-4.100c-1.700-1.200-3.900-2-6.200-2.200zM8.300 11.600a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200zm7.400 0a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200zM8.200 16.700c2.200 1.500 5.400 1.500 7.600 0l.8 1.100c-2.700 1.900-6.500 1.900-9.200 0z"/>'),
  Facebook: icon('<path d="M14 23v-9h3.300l.6-4H14V7.600c0-1.200.5-2 2.100-2H18V2.200C17.500 2.100 16.500 2 15.300 2 12.100 2 10 3.900 10 7.200V10H6.500v4H10v9z"/>'),
  More: icon('<circle cx="5" cy="12" r="2.300"/><circle cx="12" cy="12" r="2.300"/><circle cx="19" cy="12" r="2.300"/>'),
};

const finish = () => { started(); badge("finish"); note("finish"); result(); };

const result = () => {
  redraw = result;
  drawPips();
  const n = score(), mine = store.get<string | null>("state", null), beat = el("p", { className: "beat" }), body = el("div", {});
  show(...skin.head(n, versusLine(n)), beat, body);
  void info.then((d) => { beat.textContent = standing(n, d?.stats ?? null) ?? ""; });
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
  if (guess && !select.value) { select.value = guess; update(); }
};

const send = async (p: Play): Promise<Saved | null> => {
  const d = await call<Saved>("/api/score", p);
  if (d) { table = d.table; store.set("waiting", null); } else store.set("waiting", p);
  return d;
};

const count = async (st: string, body: HTMLElement) => {
  const n = score(), qs = ROUNDS[round], mineAnswers = answers;
  store.set("spot", null);
  const name = el("input", { type: "text", maxLength: 16, placeholder: "Your name (friends see it)", autocomplete: "given-name", value: store.get("name", ""), "aria-label": "Your name" });
  const r = (): Result => ({ score: n, code: st, state: STATES[st], who: cleanName(name.value) });
  const query = () => challengeQuery({ round, score: n, state: st, name: r().who });
  const link = () => `${location.origin}/${theme === "family" ? "f" : "s"}/${n}-${st}/${query()}`; // each has its own preview picture
  const message = () => shareText(skin.opener(n), qs, mineAnswers, link());
  let flash = skin.flash(r());
  const draw = () => {
    const fresh = skin.flash(r());
    (flash as ChildNode).replaceWith(fresh); flash = fresh;
    history.replaceState(null, "", link()); // the address bar holds the challenge, so the browser's own share button works too
    store.set("mine", [...new Set([...store.get<string[]>("mine", []), location.search])].slice(-60));
    // WhatsApp's short wa.me link breaks emoji, this longer address doesn't.
    whatsapp.href = "https://api.whatsapp.com/send?text=" + encodeURIComponent(message());
    links.forEach((a, i) => { a.href = places[i][1](); });
  };
  name.addEventListener("input", () => { store.set("name", r().who); draw(); });
  const whatsapp = el("a", { className: "whatsapp", target: "_blank", rel: "noopener", onclick: () => note("share") }, "Challenge on WhatsApp");
  const say = el("p", { className: "note", "aria-live": "polite" });
  // X cuts posts at 280 letters, so it gets a shorter first line. Facebook takes only the link and shows our preview picture.
  const places: [string, () => string][] = [
    ["X", () => `https://x.com/intent/post?text=${encodeURIComponent(shareText(shortOpener(n), qs, mineAnswers, link()))}`],
    ["Telegram", () => `https://t.me/share/url?url=${encodeURIComponent(link())}&text=${encodeURIComponent(shareText(skin.opener(n), qs, mineAnswers, ""))}`],
    ["Reddit", () => `https://www.reddit.com/submit?type=LINK&title=${encodeURIComponent(shareTitle(qs, mineAnswers))}&url=${encodeURIComponent(link())}`],
    ["Facebook", () => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link())}`],
  ];
  const links = places.map(([to]) => el("a", { className: "to", target: "_blank", rel: "noopener", title: `Share on ${to}`, "aria-label": `Share on ${to}`, onclick: () => note("share") }));
  links.forEach((a, i) => { a.innerHTML = PLACE_ICONS[places[i][0]]; });
  const more = !!navigator.share && el("button", { type: "button", className: "to", title: "More apps", "aria-label": "Share in another app", onclick: () => { note("share"); void navigator.share({ text: message() }).catch(() => {}); } });
  if (more) more.innerHTML = PLACE_ICONS.More;
  const copy = async () => { note("share"); try { await navigator.clipboard.writeText(message()); say.textContent = "Copied. Paste it anywhere."; } catch { prompt("Copy this:", link()); } };
  const picture = async () => {
    say.textContent = "Making your picture…"; note("share");
    try {
      const file = new File([await cardPng((css) => skin.card.svg(r(), location.host.toUpperCase(), css), skin.card.family, skin.card.font)], "guess-the-state.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: message() });
      else { const a = el("a", { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      say.textContent = "";
    } catch (e) { say.textContent = (e as Error).name === "AbortError" ? "" : "That didn't work on this phone. Take a screenshot instead."; }
  };
  const board = el("section", { className: "panel board" }), rally = el("p", { className: "rally" }), upNext = nextRound();
  body.replaceChildren(
    rally, flash,
    el("section", { className: "share" }, name, whatsapp,
      el("div", { className: "share-on" }, el("span", {}, "Share on"), ...links, more),
      el("div", { className: "pair" }, el("button", { type: "button", onclick: copy }, "Copy challenge"), el("button", { type: "button", onclick: picture }, "Get picture")), say),
    board,
    upNext === null ? el("p", { className: "note" }, "You've played every headline. New ones are coming, so check back tomorrow.")
      : el("button", { type: "button", className: "primary", onclick: () => { challenge = null; begin(upNext); } }, "Play five more"),
  );
  draw();
  const again = replayed;
  drawBoard(board, rally, st, null);
  await info;
  if (again) return drawBoard(board, rally, st, null);
  sent ??= send({ pid, r: round, a: mineAnswers, st });
  const saved = await sent;
  drawBoard(board, rally, st, saved ? (saved.counted ? "Your points are in." : "You've already added your points today. Come back tomorrow to add more.") : "The state table is resting. Your score is saved on this phone and will be added next time.");
};

const drawBoard = (board: HTMLElement, rally: HTMLElement, st: string, status: string | null) => {
  const { ranked, waiting } = rankStates(table), at = ranked.findIndex((r) => r.state === st);
  const rows = ranked.slice(0, 5).map((r, i) => [r, i] as const);
  if (at >= 5) rows.push([ranked[at], at]);
  rally.textContent = rallyLine(table, st);
  board.replaceChildren(
    el("h2", {}, "Which state knows India best?"),
    rows.length > 0 && el("ol", { className: "table" }, ...rows.map(([r, i]) => el("li", { className: r.state === st ? "me" : "" },
      el("b", {}, String(i + 1)), el("span", {}, STATES[r.state]), el("small", {}, `${r.plays.toLocaleString("en-IN")} players`), el("strong", {}, average(r).toFixed(1))))) || "",
    waiting.length > 0 && el("p", { className: "note" }, `Almost there: ${waiting.slice(0, 3).map((r) => `${STATES[r.state]} (${r.plays} of ${MIN_PLAYS})`).join(", ")}`) || "",
    status ? el("p", { className: "note" }, status) : "",
    el("button", { type: "button", className: "link", onclick: () => { store.set("state", null); sent = null; result(); } }, "Change my state"),
  );
};

const allDone = () => {
  redraw = allDone;
  answers = []; drawPips();
  show(el("section", { className: "score" }, el("p", { className: "big" }, "Done!"), el("p", {}, "You've played every headline. New ones are coming, so check back tomorrow.")),
    el("button", { type: "button", className: "primary", onclick: () => { store.set("seen", []); begin(nextRound()!); } }, "Start again"));
};

// ---------- go ----------

const logo = document.querySelector<HTMLElement>(".logo")!, plainLogo = logo.textContent!;
const drawHeader = (s: Setup) => {
  logo.replaceChildren(...(skin.brand?.() ?? [plainLogo]));
  document.getElementById("beside")!.replaceChildren(...(skin.beside?.() ?? []));
  const b = document.getElementById("theme") as HTMLButtonElement;
  const other: Theme = theme === "comic" ? "family" : "comic";
  b.innerHTML = `<span class="pic">${s.icon[other]}</span><span class="word">${s.label[other]}</span>`;
  b.setAttribute("aria-label", b.title = `Switch to the ${s.label[other].toLowerCase()} theme`);
  b.onclick = async () => {
    b.disabled = true;
    try {
      skin = await s.load(other);
      note("switch");
      theme = other; store.set("theme", other);
      document.documentElement.dataset.skin = other;
      app.replaceChildren(); drawHeader(s); redraw();
    } catch { location.assign("/" + other); // this page is older than the files online, so open the new one. The player's place is kept
    } finally { b.disabled = false; }
  };
};

export const startGame = (s: Setup) => {
  skin = s.skin; theme = s.theme; fromLink = s.fromLink;
  store.set("theme", theme);
  drawHeader(s);
  pid = store.get("pid", "") || uuid();
  store.set("pid", pid);

  const waiting = store.get<Play | null>("waiting", null);
  if (waiting) void send(waiting);

  // A reload stays where it was. Opening a link, even your own, shows the challenge.
  const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  const again = kind === "reload" || kind === "back_forward";
  const own = !!challenge && store.get<string[]>("mine", []).includes(location.search), left = store.get<Spot | null>("spot", null);
  if (!challenge) playOn();
  else if (again && left && (own || left.r === challenge.round)) playOn();
  else if (again && own && played(challenge.round)) { load(challenge.round, played(challenge.round)!); replayed = true; challenge = null; result(); }
  else if (!own && left?.r === challenge.round && left.a.length) playOn(); // they already accepted it and got interrupted
  else invite(own && !!played(challenge.round));
};
