// Uncle ji and the comic share picture, as plain SVG text. The page, the build script and the icon all use these.
import { esc, fit } from "../card.ts";

export type Mood = "idle" | "happy" | "cool" | "shock" | "cry";
export const L = 'stroke="#111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';

const FACES: Record<Mood, { brow: string; eyes: string; mouth: string; extra?: string; round: boolean }> = {
  idle: { brow: "M64 58l36-2M120 46q18-10 36 4", eyes: dots(7), mouth: `<path d="M98 140q14 5 26-3" fill="none" ${L}/>`, round: true },
  happy: { brow: "M64 54q18-14 36-2M120 52q18-12 36 2", eyes: `<path d="M72 88q12-14 24 0M124 88q12-14 24 0" fill="none" ${L}/>`, mouth: grin(), round: true },
  cool: { brow: "M66 56q16-10 32-2M122 54q16-8 32 2", eyes: `<path d="M58 74h104l-4 20c-3 14-38 14-41 0l-3-8h-8l-3 8c-3 14-38 14-41 0z" fill="#111" ${L}/><path d="M72 82l8 8M130 82l8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`, mouth: grin(), round: false },
  shock: { brow: "M64 46q18-12 34-4M122 42q18-8 34 4", eyes: dots(4), mouth: `<ellipse cx="110" cy="143" rx="12" ry="13" fill="#8c1030" ${L}/>`, extra: `<path d="M196 40l14-18M202 62l20-6M184 22l4-18" fill="none" ${L}/>`, round: true },
  cry: { brow: "M66 60q14-14 32-12M122 48q18-2 32 12", eyes: `<path d="M72 82q12 13 24 0M124 82q12 13 24 0" fill="none" ${L}/>`, mouth: `<path d="M94 146q8-12 16-3t16 1" fill="none" ${L}/>`, extra: `<path d="M70 100c-2 14-13 22-13 32a11 11 0 0 0 22 0c0-10-7-18-9-32zM150 100c2 14 13 22 13 32a11 11 0 0 1-22 0c0-10 7-18 9-32z" fill="#22c7f0" ${L}/>`, round: true },
};
function dots(r: number) { return `<circle cx="86" cy="86" r="${r}" fill="#111"/><circle cx="134" cy="86" r="${r}" fill="#111"/>`; }
function grin() { return `<path d="M82 132q28 32 56 0z" fill="#fff" ${L}/>`; }

/** Uncle ji, in a 224 by 208 box. His eyes, brows and mouth change with the answer. */
export const uncleSvg = (m: Mood) => {
  const f = FACES[m];
  return `<path d="M8 206c2-38 36-48 66-52h72c30 4 64 14 66 52z" fill="#ff3d8b" ${L}/><path d="M82 152l28 30 28-30" fill="#fff" ${L}/>
<ellipse cx="42" cy="94" rx="13" ry="17" fill="#c98555" ${L}/><ellipse cx="178" cy="94" rx="13" ry="17" fill="#c98555" ${L}/>
<path d="M48 82c0-44 28-62 62-62s62 18 62 62c0 48-26 82-62 82S48 130 48 82z" fill="#c98555" ${L}/>
<path d="M45 80C36 34 66 6 112 8c48 0 72 30 63 72-5-16-13-26-24-32-26 8-60 4-78-6-14 8-23 21-28 38z" fill="#111" ${L}/>
${f.round ? `<circle cx="86" cy="86" r="23" fill="#fff" ${L}/><circle cx="134" cy="86" r="23" fill="#fff" ${L}/><path d="M109 84h2" ${L}/>` : ""}${f.eyes}<path d="${f.brow}" fill="none" ${L}/>
${f.mouth}<path d="M110 114c-14-11-44-9-60 14 20 8 44 7 60-4 16 11 40 12 60 4-16-23-46-25-60-14z" fill="#111"/>${f.extra ?? ""}`;
};
/** The face for a final score out of five. */
export const mood = (n: number): Mood => (["cry", "shock", "idle", "idle", "happy", "cool"] as const)[n];

export const starPoints = (cx: number, cy: number, rx: number, ry: number, n = 14, inner = 0.74) => Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inner : 1 - (i % 4 ? 0.07 : 0), t = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
  return `${(cx + Math.cos(t) * rx * r).toFixed(1)},${(cy + Math.sin(t) * ry * r).toFixed(1)}`;
}).join(" ");

const ENDINGS = (s: string) => [`${s} FAINTS IN SHOCK`, `PLOT TWIST IN ${s}`, `${s}'S COMIC SIDEKICK`, `${s}'S SIDE HERO`, `ALMOST ${s}'S HERO`, `${s}'S HERO ARRIVES`];
export const lines = (n: number, state: string, who: string): [string, string] => [`${(who || "Unknown hero").toUpperCase()} GETS ${n} OUT OF 5`, ENDINGS(state.toUpperCase())[n]];

const OUT = 'stroke="#111" paint-order="stroke" stroke-linejoin="round" text-anchor="middle"';
/** The 1200 by 630 picture. "n" is null for the general picture that isn't about anyone's score. */
export const comicCard = (top: [string, string], bottom: string, n: number | null, site: string, css = "") => {
  const a = fit(top[0], 560, 96, 0.55), m = fit(top[1], 560, 104, 0.55), b = fit(bottom, 1070, 96, 0.55);
  const rays = Array.from({ length: 12 }, (_, i) => {
    const p = (k: number) => { const t = (k / 24) * Math.PI * 2; return `${(270 + Math.cos(t) * 1400).toFixed(0)},${(330 + Math.sin(t) * 1400).toFixed(0)}`; };
    return `<path d="M270 330L${p(i * 2)} ${p(i * 2 + 1)}z" fill="#ffc400"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Lilita One"><style>${css}</style>
<rect width="1200" height="630" fill="#ffe500"/>${rays}<g transform="translate(40 52) scale(2.05)">${uncleSvg(n === null ? "shock" : mood(n))}</g>
<g transform="translate(790 206) rotate(-4)"><polygon points="${starPoints(0, 0, 400, 192, 18, 0.82)}" fill="#ff2d6f" stroke="#111" stroke-width="10" stroke-linejoin="round"/>
<text x="0" y="${-50 + a * 0.36}" font-size="${a}" fill="#fff" ${OUT} stroke-width="13">${esc(top[0])}</text><text x="0" y="${56 + m * 0.36}" font-size="${m}" fill="#ffe500" ${OUT} stroke-width="14">${esc(top[1])}</text></g>
<rect x="30" y="442" width="1140" height="158" fill="#22c7f0" stroke="#111" stroke-width="10"/><text x="600" y="${506 + b * 0.36}" font-size="${b}" fill="#fff" ${OUT} stroke-width="13">${esc(bottom)}</text>
<text x="600" y="585" font-size="${fit(site, 900, 30, 0.62)}" fill="#111" text-anchor="middle" letter-spacing="2">${esc(site)}</text></svg>`;
};
/** The picture for someone's result, from the two lines they share. */
export const resultCard = ([one, two]: [string, string], n: number, site: string, css = "") => {
  const cut = one.lastIndexOf(" GETS ") + 5;
  return comicCard([one.slice(0, cut), one.slice(cut + 1)], two, n, site, css);
};
