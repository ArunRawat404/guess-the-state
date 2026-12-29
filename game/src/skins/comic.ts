import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/baloo-2/latin-700.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/baloo-2/devanagari-700.css";
import font from "@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url";
import "../style.css";
import "./comic.css";
import { fit } from "../card.ts";
import { classic, el, type Ask, type Skin } from "../game.ts";
import { L, lines, mood, resultCard, starPoints, uncleSvg, type Mood } from "./comic-card.ts";

const svg = (cls: string, box: string, html: string) => { const s = el("span", { className: cls, "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="${box}">${html}</svg>`; return s; };
const uncle = (m: Mood) => svg("uncle " + m, "0 0 224 208", uncleSvg(m));
const burst = (word: string, fill: string, cls = "burst") => svg(cls, "0 0 260 170",
  `<polygon points="${starPoints(130, 85, 126, 81)}" fill="${fill}" ${L}/><text x="130" y="${85 + 22}" font-size="${fit(word, 176, 62, 0.52)}" text-anchor="middle" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${word}</text>`);

const ASKS = ["Which state is this, yaar?", "Think, beta, think!", "I know this one. Do you?", "Arre, who does this?!", "Last one. No pressure."];
const RIGHT = [(s: string) => `${s}! Arre wah!`, (s: string) => `${s}! No cap, beta!`, (s: string) => `${s}! Full marks!`, (s: string) => `${s}! Kya baat hai!`, (s: string) => `${s}! Big brain!`];
const WRONG = [(s: string) => `Arre! It was ${s}!`, (s: string) => `${s}, beta. Skill issue.`, (s: string) => `Uff! It was ${s}!`, (s: string) => `Bro. It was ${s}.`, (s: string) => `Baap re! It was ${s}!`];
const QUIPS = ["Uncle ji needs to sit down.", "Uncle ji is telling everyone.", "Uncle ji expected more.", "Uncle ji nods slowly.", "Uncle ji is impressed.", "Uncle ji is crying happy tears."];
const turn = (a: Ask) => (a.round + a.index) % 5;
const month = (d: string) => new Date(d + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

export default {
  name: "Masala Comic",
  ask: classic({
    frame: (h, a) => el("div", { className: "page" },
      el("article", { className: "box" }, el("p", { className: "caption" }, "100% real news" + (a.q.d ? ` · ${month(a.q.d)}` : "")), h),
      el("div", { className: "talk" }, uncle("idle"), el("div", { className: "side" }, el("p", { className: "speech", "aria-live": "polite" }, ASKS[a.index])))),
    prompt: "",
    right: (s, a) => RIGHT[turn(a)](s), wrong: (s, a) => WRONG[turn(a)](s), next: "Next page", last: "The end",
    after: (ok, a, app) => {
      const verdict = app.querySelector(".verdict")!, odd = turn(a) % 2;
      app.querySelector(".uncle")!.replaceWith(uncle(ok ? (odd ? "cool" : "happy") : odd ? "cry" : "shock"));
      app.querySelector(".speech")!.textContent = verdict.textContent;
      verdict.remove();
      app.querySelector(".side")!.append(burst(ok ? "SAHI!" : "GALAT!", ok ? "#12b76a" : "#ff2d2d"));
    },
  }),
  head: (n, versus) => [el("section", { className: "score" }, burst(`${n}/5`, n >= 4 ? "#12b76a" : n <= 1 ? "#ff2d2d" : "#22a7f0", "big-burst"), el("p", {}, versus ?? QUIPS[n]))],
  lines,
  flash: (one, two, n) => el("article", { className: "cover" }, el("p", { className: "l1" }, one), uncle(mood(n)), el("p", { className: "l2" }, two)),
  shout: "💥 PLOT TWIST!",
  card: { family: "Lilita One", font, svg: (l, n, _, site, css) => resultCard(l, n, site, css) },
} satisfies Skin;
