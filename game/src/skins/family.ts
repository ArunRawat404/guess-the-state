import "@fontsource/hind/latin-400.css";
import "@fontsource/hind/latin-700.css";
import "@fontsource/hind/devanagari-400.css";
import "@fontsource/hind/devanagari-700.css";
import "@fontsource/lobster/latin-400.css";
import font from "@fontsource/hind/files/hind-latin-700-normal.woff2?url";
import "../style.css";
import "./family.css";
import { el, month, scrollPage, type Ask, type Child, type Skin } from "../game.ts";
import { titleOf, type Question } from "../logic.ts";
import { STATES } from "../states.ts";
import { familyResult, myLine, VERDICTS } from "./family-card.ts";
import { faceSvg, type Member } from "./family-faces.ts";
import { greeting } from "./family-morning.ts";

const SENDERS: Member[] = ["Fufaji", "Bua", "Chotu", "Mummy", "Papa"];
/** What they say about a headline that has no line of its own in questions/rounds.txt. */
const HOOKS = ["Hamare zamane mein yeh sab nahi hota tha.", "Good morning 🌹 Also what is this", "bro WHAT 😭", "Read this. Then come and eat.", "This is true. I checked."];
const YES: [Member, (s: string) => string][] = [
  ["Mummy", (s) => `Shabash beta! ${s} 👏`], ["Papa", (s) => `Correct. ${s}. School fees recovered.`], ["Bua", (s) => `${s}! So intelligent. When is the wedding?`],
  ["Chotu", (s) => `ok genius 🙄 yes ${s}`], ["Fufaji", (s) => `${s}. I was about to say the same.`]];
const NO: [Member, (s: string) => string][] = [
  ["Papa", (s) => `It was ${s}. Is this why we paid for tuition?`], ["Chotu", (s) => `😂😂 it was ${s}`], ["Bua", (s) => `${s}, beta. Sharma ji's son got it right.`],
  ["Mummy", (s) => `${s}. Never mind. Eat something.`], ["Fufaji", (s) => `Wrong! ${s}. Hamare zamane mein we knew all this.`]];

const face = (who: Member, cls = "face") => { const f = el("span", { className: cls, "aria-hidden": "true" }); f.innerHTML = faceSvg(who); return f; };
/** One message. "more" means the same person's next message follows, so only the last one shows their picture. */
const bubble = (who: Member | null, inside: Child[], cls = "", more = false) => el("div", { className: `msg ${who ? "them" : "me"} ${cls}` },
  who && (more ? el("span", { className: "face none" }) : face(who)), el("div", { className: "bubble" }, ...inside));
const name = (who: Member) => el("b", { className: "who " + who.toLowerCase() }, who);
const chip = (text: string, cls = "") => el("p", { className: "chip" + cls }, text);
/** The white tray at the bottom. The Mindcase badge covers the right end of its last line, so that text keeps to the left. */
const tray = (...inside: Child[]) => el("div", { className: "tray" }, el("div", { className: "tray-box" }, ...inside),
  el("p", { className: "tiny" }, "Real headlines, found with ", el("a", { href: "https://mindcase.co", target: "_blank", rel: "noopener" }, "Mindcase")));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms: number) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const down = (smooth = true) => scrollPage("end", smooth && !calm);

/** Who sends a headline, what they say about it, and which reply the family gives. The same every time it is drawn. */
const script = (q: Question, turn: number) => {
  const [, joker, joke] = q.j?.match(/^(\w+): (.*)$/) ?? [];
  const sender = (joker as Member | undefined) ?? SENDERS[turn];
  return { sender, hook: joke ?? HOOKS[SENDERS.indexOf(sender)], reply: (ok: boolean) => (ok ? YES : NO)[turn] };
};
const forward = (q: Question, turn: number, headline: HTMLElement, cls = "") => {
  const { sender, hook } = script(q, turn);
  return [chip(q.d ? `Real news · ${month(q.d)}` : "Real news", cls),
    bubble(sender, [name(sender), el("small", { className: "fwd" }, "Forwarded many times"), headline], "news-msg" + cls, true),
    bubble(sender, [el("p", {}, hook)], cls)];
};
const myAnswer = (q: Question, n: number, ok: boolean) => bubble(null, [el("p", {}, STATES[q.o[n]]), el("span", { className: "react" }, ok ? "❤️ 5" : "😂 4")], ok ? "yes" : "no");
const familyReply = (q: Question, turn: number, ok: boolean, ...more: Child[]) => {
  const [who, words] = script(q, turn).reply(ok);
  return bubble(who, [name(who), el("p", {}, words(STATES[q.s])), ...more]);
};

let helloRound: number | null = null; // the round Papa's picture belongs to: the first one of this visit

const ask = async (a: Ask, app: HTMLElement) => {
  let chat = app.querySelector<HTMLElement>(".chat");
  const turn = (a.round + a.index) % 5;
  const first = helloRound === null && a.index === 0 && a.picked === null; // Papa's picture arrives first, then the headline
  helloRound ??= a.round;
  if (!chat || a.index === 0) {
    // Everything said so far, so changing the theme or reloading never loses a message.
    chat = el("div", { className: "chat", "aria-live": "polite" });
    if (helloRound === a.round) chat.append(chip("Fufaji added you"), bubble("Papa", [name("Papa"), greeting()], "pic"));
    a.past.forEach((p, k) => { const t = (a.round + k) % 5; chat!.append(...forward(p.q, t, p.headline), myAnswer(p.q, p.n, p.ok), familyReply(p.q, t, p.ok)); });
    app.replaceChildren(chat);
  }
  app.querySelector(".tray")?.remove();
  const buttons = a.q.o.map((code, n) => el("button", { type: "button", className: "option", onclick: () => void reply(n) }, STATES[code]));
  const helped = () => { chat!.append(bubble("Fufaji", [name("Fufaji"), el("p", {}, "One of these two. 100% sure. Maybe.")])); down(); };
  const bar = tray(el("div", { className: "prompt-row" }, el("p", { className: "prompt" }, "Which state?"), a.help(buttons, "Ask Fufaji", helped)), el("div", { className: "options" }, ...buttons));

  let done = false;
  const reply = async (n: number, wait = pause) => {
    if (done) return;
    done = true;
    const ok = a.answer(n);
    const typing = bubble(script(a.q, turn).reply(ok)[0], [el("p", { className: "typing", "aria-label": "typing" }, el("i", {}), el("i", {}), el("i", {}))]);
    buttons.forEach((b, k) => { b.disabled = true; if (k === n) b.classList.add("mine"); });
    chat!.append(myAnswer(a.q, n, ok)); await wait(180);
    chat!.append(typing); down(); await wait(620);
    typing.replaceWith(familyReply(a.q, turn, ok, a.fact()));
    const next = el("button", { type: "button", className: "primary", onclick: a.next }, a.last ? "Show the family my score" : "Next forward");
    bar.querySelector(".tray-box")!.replaceChildren(next, a.source()); down(); next.focus({ preventScroll: true });
  };

  chat.append(...forward(a.q, turn, a.headline, first ? " later" : ""));
  app.append(bar);
  if (a.picked !== null) return void reply(a.picked, async () => {});
  if (first) { scrollPage("top"); await pause(800); if (!done) down(); await document.fonts.ready; if (!done) down(); } else down(a.past.length > 0);
};

const MEMBERS: [Member, string][] = [["Papa", "Sends good morning before sunrise"], ["Fufaji", "Forwards everything, checks nothing"], ["Mummy", "Has read the news. Has made lunch"], ["Bua", "Wants to know about your wedding"], ["Chotu", "On mute since 2021"]];

export default {
  name: "Family Group",
  brand: () => [el("span", { className: "group", "aria-hidden": "true" }, face("Mummy"), face("Papa")), el("span", {}, el("b", {}, "Family Group 🙏"), el("small", {}, "Guess the State"))],
  beside: () => [el("h2", {}, "Guess the State"), el("p", {}, "Real Indian headlines. One very confident family. Which state did it happen in?"),
    el("ul", {}, ...MEMBERS.map(([who, line]) => el("li", {}, face(who), el("span", {}, el("b", {}, who), line))))],
  ask: (a, app) => void ask(a, app),
  head: (n, versus) => [el("div", { className: "chat" }, bubble(null, [el("p", { className: "big" }, `${n}/5`), el("span", { className: "react" }, n >= 3 ? "❤️ 5" : "😂 5")], n >= 3 ? "yes" : "no"),
    versus ? bubble("Chotu", [name("Chotu"), el("p", {}, versus)]) : bubble("Bua", [name("Bua"), el("p", {}, `So you are ${titleOf(n).full}. Send this to everyone.`)]))],
  flash: ({ score: n, state, who }) => el("article", { className: "chat shot" }, bubble(null, [el("p", {}, myLine(n, who)), el("small", {}, `Team ${state}`)], n >= 3 ? "yes" : "no"), bubble(VERDICTS[n][0], [name(VERDICTS[n][0]), el("p", {}, VERDICTS[n][1])])),
  opener: (n) => (n >= 3 ? `😎 I got ${n}/5. The family calls me ${titleOf(n).full}.` : `😭 The whole family is disappointed in me. I'm officially ${titleOf(n).full}.`),
  invite: (i, app) => {
    app.replaceChildren(el("div", { className: "chat" }, i.note && chip(i.note), chip(`${i.who} added you`),
      bubble("Fufaji", [name("Fufaji"), el("h1", { className: "headline" }, `${i.title}!`), el("p", {}, i.line)], "news-msg", true), bubble("Fufaji", [el("p", {}, i.small)])),
      tray(...i.buttons));
  },
  card: { family: "Hind", font, svg: (r, site, css) => familyResult(r.score, r.state, r.who, site, css) },
} satisfies Skin;
