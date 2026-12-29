import "@fontsource/hind/latin-400.css";
import "@fontsource/hind/latin-700.css";
import "@fontsource/hind/devanagari-400.css";
import "@fontsource/hind/devanagari-700.css";
import font from "@fontsource/hind/files/hind-latin-700-normal.woff2?url";
import "../style.css";
import "./family.css";
import { esc, fit, rows, textRows } from "../card.ts";
import { dareLine, el, type Ask, type Child, type Skin } from "../game.ts";
import { STATES } from "../states.ts";

const FACE: Record<string, string> = { Fufaji: "👴🏽", Bua: "👵🏽", Mummy: "👩🏽", Papa: "👨🏽", Chotu: "👦🏽" };
const SENDERS = ["Fufaji", "Bua", "Chotu", "Mummy", "Papa"];
const HOOKS = ["Beta see this 😳", "Good morning 🌹 Also what is this", "bro WHAT 😭", "Read this. Then come and eat.", "This is true. I checked."];
const YES: [string, (s: string) => string][] = [
  ["Mummy", (s) => `Shabash beta! ${s} 👏`], ["Papa", (s) => `Correct. ${s}. School fees recovered.`], ["Bua", (s) => `${s}! So intelligent. When is the wedding?`],
  ["Chotu", (s) => `ok genius 🙄 yes ${s}`], ["Fufaji", (s) => `${s}. I was about to say the same.`]];
const NO: [string, (s: string) => string][] = [
  ["Papa", (s) => `It was ${s}. Is this why we paid for tuition?`], ["Chotu", (s) => `😂😂 it was ${s}`], ["Bua", (s) => `${s}, beta. Sharma ji's son got it right.`],
  ["Mummy", (s) => `${s}. Never mind. Eat something.`], ["Fufaji", (s) => `Wrong! ${s}. In our time we knew all this.`]];
const ENDINGS: [string, string][] = [
  ["Papa", "Papa has left the group."], ["Mummy", "Sharma ji's son got 5 out of 5."], ["Fufaji", "In our time we knew every state."],
  ["Mummy", "Eat something and try again."], ["Papa", "Where did the 1 mark go?"], ["Papa", "Forwarding this to everyone."]];

const bubble = (who: string | null, ...inside: Child[]) => el("div", { className: "msg " + (who ? "them" : "me") },
  who && el("span", { className: "face", "aria-hidden": "true" }, FACE[who]),
  el("div", { className: "bubble" }, who && el("b", { className: "who " + who.toLowerCase() }, who), ...inside));
const topbar = () => el("div", { className: "topbar" }, el("span", { className: "group", "aria-hidden": "true" }, "👨‍👩‍👧‍👦"), el("div", {}, el("b", {}, "Family Group 🙏"), el("small", {}, "Papa, Mummy, Bua, Fufaji, Chotu, You")));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms: number) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const down = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: calm ? "auto" : "smooth" });

const ask = async (a: Ask, app: HTMLElement) => {
  let chat = app.querySelector<HTMLElement>(".chat");
  if (a.index === 0 || !chat) { chat = el("div", { className: "chat", "aria-live": "polite" }); app.replaceChildren(topbar(), ...(a.dare ? [dareLine(a.dare)] : []), chat); }
  app.querySelector(".replies")?.remove();
  const turn = (a.round + a.index) % 5;
  const news = bubble(SENDERS[turn], el("small", { className: "fwd" }, "↪ Forwarded many times"), a.headline, el("p", {}, HOOKS[turn]));
  const replies = el("div", { className: "replies" }, el("p", { className: "prompt" }, "Which state? Tap to reply"),
    ...a.q.o.map((code, n) => el("button", { type: "button", className: "option", onclick: () => void reply(n) }, STATES[code])));

  const reply = async (n: number) => {
    if (replies.dataset.done) return;
    replies.dataset.done = "1";
    const ok = a.answer(n), s = STATES[a.q.s], [who, say] = (ok ? YES : NO)[turn];
    const mine = bubble(null, el("p", {}, STATES[a.q.o[n]]), el("span", { className: "tick " + (ok ? "yes" : "no") }, ok ? "✓✓" : "✕"));
    const typing = bubble(who, el("p", { className: "typing", "aria-label": "typing" }, el("i", {}), el("i", {}), el("i", {})));
    replies.replaceChildren();
    chat!.append(mine); await pause(180);
    chat!.append(typing); down(); await pause(650);
    typing.replaceWith(bubble(who, el("p", {}, say(s)), a.fact(), a.source()));
    const next = el("button", { type: "button", className: "primary", onclick: a.next }, a.last ? "Show the family my score" : "Next forward");
    replies.replaceChildren(next); down(); next.focus({ preventScroll: true });
  };

  chat.append(news);
  app.append(replies);
  if (a.index) down(); else scrollTo(0, 0);
};

export default {
  name: "Family Group",
  ask: (a, app) => void ask(a, app),
  head: (n, versus) => [topbar(), el("div", { className: "chat" }, bubble(null, el("p", { className: "big" }, `${n}/5`)), versus ? bubble("Chotu", el("p", {}, versus)) : bubble("Bua", el("p", {}, "Tell everyone which state you played for.")))],
  lines: (n, state, who) => [`${who || "I"} got ${n}/5 for ${state}`, ENDINGS[n][1]],
  flash: (one, two, n) => el("article", { className: "chat shot" }, bubble(null, el("p", {}, one)), bubble(ENDINGS[n][0], el("p", {}, two))),
  shout: "👨‍👩‍👧‍👦 Family group update:",
  card: {
    family: "Hind", font,
    svg: ([one, two], n, _, site, css) => {
      const a = rows(one, 24), b = rows(two, 24), size = (l: string[]) => fit(l.reduce((x, y) => (y.length > x.length ? y : x)), 800, 76, 0.54);
      const sa = size(a), sb = size(b);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Hind" font-weight="700"><style>${css}</style>
<rect width="1200" height="630" fill="#ffd9c7"/><rect width="1200" height="104" fill="#7a1236"/><text x="56" y="70" font-size="50" fill="#fff">Family Group</text><text x="1144" y="68" font-size="${fit(site, 640, 36, 0.62)}" fill="#ffc93c" text-anchor="end">${esc(site)}</text>
<path d="M1160 140v200a24 24 0 0 1-24 24H300a24 24 0 0 1-24-24V164a24 24 0 0 1 24-24z" fill="#ffc93c"/>${textRows(a, 718, 252, sa, 'fill="#2b0a17" text-anchor="middle"')}
<path d="M40 392v190a24 24 0 0 0 24 24h836a24 24 0 0 0 24-24V416a24 24 0 0 0-24-24z" fill="#fff"/><text x="80" y="438" font-size="32" fill="#c2185b">${esc(ENDINGS[n][0])}</text>${textRows(b, 482, 526, sb, 'fill="#2b0a17" text-anchor="middle"', 1.02)}</svg>`;
    },
  },
} satisfies Skin;
