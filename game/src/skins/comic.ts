import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/baloo-2/latin-700.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/baloo-2/devanagari-700.css";
import font from "@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url";
import "../style.css";
import "./comic.css";
import { fit } from "../card.ts";
import { classic, el, month, type Ask, type Skin } from "../game.ts";
import { titleOf } from "../logic.ts";
import { L, mood, resultCard, star, starPoints, uncleSvg, type Mood } from "./comic-card.ts";

const svg = (cls: string, box: string, html: string) => { const s = el("span", { className: cls, "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="${box}">${html}</svg>`; return s; };
const uncle = (m: Mood) => svg("uncle " + m, "0 0 224 208", uncleSvg(m));
const burst = (word: string, fill: string, cls = "burst") => svg(cls, "0 0 260 170",
  `<polygon points="${starPoints(130, 85, 126, 81)}" fill="${fill}" ${L}/><text x="130" y="${85 + 22}" font-size="${fit(word, 176, 62, 0.52)}" text-anchor="middle" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${word}</text>`);

const ASKS = ["Welcome! Read this one.", "Think, beta, think!", "I know this one. Do you?", "Arre, who does this?!", "Last one. No pressure."];
/** Uncle says Fufaji's lines here. The rest of the family stays in the chat. */
const talk = (a: Ask) => (a.q.j?.startsWith("Fufaji: ") ? a.q.j.slice(8) : ASKS[a.index]);
const say = (text: string) => el("p", { className: "speech" + (text.length > 48 ? " long" : ""), "aria-live": "polite" }, text);
const swapUncle = (app: HTMLElement, m: Mood, text: string) => {
  app.querySelector(".uncle")!.replaceWith(uncle(m));
  const s = app.querySelector(".speech")!;
  s.textContent = text; s.classList.toggle("long", text.length > 48);
};
const RIGHT = [(s: string) => `${s}! Arre wah!`, (s: string) => `${s}! No cap, beta!`, (s: string) => `${s}! Full marks!`, (s: string) => `${s}! Kya baat hai!`, (s: string) => `${s}! Big brain!`];
const WRONG = [(s: string) => `Arre! It was ${s}!`, (s: string) => `${s}, beta. Skill issue.`, (s: string) => `Uff! It was ${s}!`, (s: string) => `Bro. It was ${s}.`, (s: string) => `Baap re! It was ${s}!`];
const QUIPS = ["Uncle ji needs to sit down.", "Uncle ji is telling everyone.", "Uncle ji expected more.", "Uncle ji nods slowly.", "Uncle ji is impressed.", "Uncle ji is crying happy tears."];
const turn = (a: Ask) => (a.round + a.index) % 5;

export default {
  name: "Masala Comic",
  beside: () => [el("h2", {}, "Guess the State"), el("p", { className: "speech" }, "Real news. Real states. I will be judging you."), uncle("cool")],
  ask: classic({
    frame: (h, a) => el("div", { className: "page" },
      el("article", { className: "box" }, el("p", { className: "caption" }, "100% real news" + (a.q.d ? ` · ${month(a.q.d)}` : "")), h),
      el("div", { className: "talk" }, uncle("idle"), el("div", { className: "side" }, say(talk(a))))),
    prompt: "Which state is this?",
    helped: (app) => swapUncle(app, "cool", "One of these two. Trust me."),
    right: (s, a) => RIGHT[turn(a)](s), wrong: (s, a) => WRONG[turn(a)](s), next: "Next page", last: "The end",
    after: (ok, a, app) => {
      const verdict = app.querySelector(".verdict")!, odd = turn(a) % 2;
      swapUncle(app, ok ? (odd ? "cool" : "happy") : odd ? "cry" : "shock", verdict.textContent!);
      verdict.remove();
      app.querySelector(".side")!.append(burst(ok ? "SAHI!" : "GALAT!", ok ? "#12b76a" : "#ff2d2d"));
    },
  }),
  head: (n, versus) => [el("section", { className: "score" }, burst(`${n}/5`, n >= 4 ? "#12b76a" : n <= 1 ? "#ff2d2d" : "#22a7f0", "big-burst"), el("p", {}, versus ?? QUIPS[n]))],
  flash: ({ score: n, state, who }) => el("article", { className: "cover" }, el("p", { className: "l1" }, star(n, who).join(" ")), uncle(mood(n)),
    el("p", { className: "l2" }, titleOf(n).name.toUpperCase(), el("small", {}, `Team ${state}`))),
  opener: (n) => (n >= 3 ? `😎 I got ${n}/5. Uncle ji calls me ${titleOf(n).full}.` : `😭 Uncle ji is disappointed in me. I'm officially ${titleOf(n).full}.`),
  invite: (i, app) => app.replaceChildren(el("section", { className: "invite" },
    i.note && el("p", { className: "own" }, i.note),
    el("article", { className: "cover" }, el("h1", { className: "l1" }, i.title.toUpperCase()), uncle("cool"), el("p", { className: "l2" }, i.line)),
    el("p", { className: "small" }, i.small), ...i.buttons)),
  card: { family: "Lilita One", font, svg: (r, site, css) => resultCard(r.score, r.state, r.who, site, css) },
} satisfies Skin;
