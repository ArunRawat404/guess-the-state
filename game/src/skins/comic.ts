import "@fontsource/modak/latin-400.css";
import "@fontsource/baloo-2/latin-700.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/baloo-2/devanagari-700.css";
import font from "@fontsource/modak/files/modak-latin-400-normal.woff2?url";
import "../style.css";
import "./comic.css";
import { esc, fit } from "../card.ts";
import { classic, el, type Skin } from "../game.ts";

type Mood = "idle" | "happy" | "shock";
const L = 'stroke="#111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
/** Uncle ji. His eyes, brows and mouth change with the answer. */
const uncleSvg = (m: Mood) => {
  const eye = m === "shock" ? 4 : 7, brow = m === "shock" ? "M64 46q18-12 34-4M122 42q18-8 34 4" : m === "happy" ? "M64 54q18-14 36-2M120 52q18-12 36 2" : "M64 58l36-2M120 46q18-10 36 4";
  const eyes = m === "happy" ? `<path d="M72 88q12-14 24 0M124 88q12-14 24 0" fill="none" ${L}/>` : `<circle cx="86" cy="86" r="${eye}" fill="#111"/><circle cx="134" cy="86" r="${eye}" fill="#111"/>`;
  const mouth = m === "shock" ? `<ellipse cx="110" cy="143" rx="12" ry="13" fill="#8c1030" ${L}/>` : m === "happy" ? `<path d="M82 132q28 32 56 0z" fill="#fff" ${L}/>` : `<path d="M98 140q14 5 26-3" fill="none" ${L}/>`;
  return `<path d="M8 206c2-38 36-48 66-52h72c30 4 64 14 66 52z" fill="#ff3d8b" ${L}/><path d="M82 152l28 30 28-30" fill="#fff" ${L}/>
<ellipse cx="42" cy="94" rx="13" ry="17" fill="#c98555" ${L}/><ellipse cx="178" cy="94" rx="13" ry="17" fill="#c98555" ${L}/>
<path d="M48 82c0-44 28-62 62-62s62 18 62 62c0 48-26 82-62 82S48 130 48 82z" fill="#c98555" ${L}/>
<path d="M45 80C36 34 66 6 112 8c48 0 72 30 63 72-5-16-13-26-24-32-26 8-60 4-78-6-14 8-23 21-28 38z" fill="#111" ${L}/>
<circle cx="86" cy="86" r="23" fill="#fff" ${L}/><circle cx="134" cy="86" r="23" fill="#fff" ${L}/><path d="M109 84h2" ${L}/>${eyes}<path d="${brow}" fill="none" ${L}/>
${mouth}<path d="M110 114c-14-11-44-9-60 14 20 8 44 7 60-4 16 11 40 12 60 4-16-23-46-25-60-14z" fill="#111"/>
${m === "shock" ? `<path d="M196 40l14-18M202 62l20-6M184 22l4-18" fill="none" ${L}/>` : ""}`;
};
const starPoints = (cx: number, cy: number, rx: number, ry: number, n = 14, inner = 0.74) => Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inner : 1 - (i % 4 ? 0.07 : 0), t = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
  return `${(cx + Math.cos(t) * rx * r).toFixed(1)},${(cy + Math.sin(t) * ry * r).toFixed(1)}`;
}).join(" ");
const svg = (cls: string, box: string, html: string) => { const s = el("span", { className: cls, "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="${box}">${html}</svg>`; return s; };
const uncle = (m: Mood) => svg("uncle", "0 0 224 208", uncleSvg(m));
const burst = (word: string, fill: string, cls = "burst") => svg(cls, "0 0 260 170",
  `<polygon points="${starPoints(130, 85, 126, 81)}" fill="${fill}" ${L}/><text x="130" y="${85 + 21}" font-size="${fit(word, 176, 64, 0.52)}" text-anchor="middle" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${word}</text>`);
const mood = (n: number): Mood => (n >= 4 ? "happy" : n <= 1 ? "shock" : "idle");

const CAPTIONS = ["Meanwhile, somewhere in India…", "That same morning…", "Nobody was ready for this…", "Suddenly…", "And then this happened…"];
const QUIPS = ["Uncle ji needs to sit down.", "Uncle ji is telling everyone.", "Uncle ji expected more.", "Uncle ji nods slowly.", "Uncle ji is impressed.", "Uncle ji is crying happy tears."];
const ENDINGS = (s: string) => [`${s} FAINTS IN SHOCK`, `PLOT TWIST IN ${s}`, `${s}'S COMIC SIDEKICK`, `${s}'S SIDE HERO`, `ALMOST ${s}'S HERO`, `${s}'S HERO ARRIVES`];

export default {
  name: "Masala Comic",
  ask: classic({
    frame: (h, a) => el("div", { className: "page" },
      el("article", { className: "box" }, el("p", { className: "caption" }, CAPTIONS[(a.round + a.index) % 5]), h),
      el("div", { className: "talk" }, uncle("idle"), el("p", { className: "speech", "aria-live": "polite" }, "Which state is this, yaar?"))),
    prompt: "Tap the state",
    right: (s) => `${s}! Arre wah!`, wrong: (s) => `Arre! It was ${s}!`, next: "Next page", last: "The end",
    after: (ok, _, app) => {
      app.querySelector(".uncle")!.replaceWith(uncle(ok ? "happy" : "shock"));
      app.querySelector(".speech")!.textContent = app.querySelector(".verdict")!.textContent;
      app.querySelector(".verdict")!.remove();
      app.querySelector(".talk")!.append(burst(ok ? "SAHI!" : "GALAT!", ok ? "#12b76a" : "#ff2d2d"));
    },
  }),
  head: (n, versus) => [el("section", { className: "score" }, burst(`${n}/5`, n >= 4 ? "#12b76a" : n <= 1 ? "#ff2d2d" : "#22a7f0", "big-burst"), el("p", {}, versus ?? QUIPS[n]))],
  lines: (n, state, who) => [`${(who || "Unknown hero").toUpperCase()} GETS ${n} OUT OF 5`, ENDINGS(state.toUpperCase())[n]],
  flash: (one, two, n) => el("article", { className: "cover" }, el("p", { className: "l1" }, one), uncle(mood(n)), el("p", { className: "l2" }, two)),
  shout: "💥 PLOT TWIST!",
  card: {
    family: "Modak", font,
    svg: ([one, two], n, _, site, css) => {
      const [who, marks] = [one.slice(0, one.indexOf(" GETS ") + 5), one.slice(one.indexOf(" GETS ") + 6)], a = fit(who, 540, 92, 0.6), b = fit(two, 1060, 92, 0.54), out = 'stroke="#111" paint-order="stroke" stroke-linejoin="round"';
      const rays = Array.from({ length: 12 }, (_, i) => { const p = (k: number) => { const t = (k / 24) * Math.PI * 2; return `${270 + Math.cos(t) * 1400},${330 + Math.sin(t) * 1400}`; }; return `<path d="M270 330L${p(i * 2)} ${p(i * 2 + 1)}z" fill="#ffc400"/>`; }).join("");
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Modak"><style>${css}</style>
<rect width="1200" height="630" fill="#ffe500"/>${rays}<g transform="translate(40 52) scale(2.05)">${uncleSvg(mood(n))}</g>
<g transform="translate(790 206) rotate(-4)"><polygon points="${starPoints(0, 0, 400, 186, 18, 0.82)}" fill="#ff2d6f" stroke="#111" stroke-width="10" stroke-linejoin="round"/><text x="0" y="${-46 + a * 0.34}" font-size="${a}" fill="#fff" ${out} stroke-width="13" text-anchor="middle">${esc(who)}</text><text x="0" y="82" font-size="96" fill="#ffe500" ${out} stroke-width="14" text-anchor="middle">${esc(marks)}</text></g>
<rect x="30" y="442" width="1140" height="158" fill="#22c7f0" stroke="#111" stroke-width="10"/><text x="600" y="${508 + b * 0.34}" font-size="${b}" fill="#fff" ${out} stroke-width="13" text-anchor="middle">${esc(two)}</text>
<text x="600" y="584" font-size="${fit(site, 900, 30, 0.6)}" fill="#111" text-anchor="middle" letter-spacing="2">${esc(site)}</text></svg>`;
    },
  },
} satisfies Skin;
