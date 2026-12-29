// The "Good Morning" picture every Indian family group gets. Drawn here, and animated with CSS, so there is no GIF to download.
import { el } from "../game.ts";

const DEEP = ["Life is like tea. Sip slowly.", "A smile is free. Petrol is not.", "Be happy. Or at least look happy.", "Early to bed, early to forward.", "Trust in God. But lock your scooter.", "Kindness is free. Data pack is not.", "Every day is a gift. Today is Papa's."];
const rose = (x: number, y: number, size: number, c = "#e8174e", d = "#a80b35") => `<g transform="translate(${x} ${y}) scale(${size})"><g class="gm-sway">
<path d="M0 6C-2 24-1 36 0 52" fill="none" stroke="#1f7a35" stroke-width="4" stroke-linecap="round"/><path d="M0 30C-16 26-20 14-20 12-8 12 0 20 0 30zM0 40C14 36 20 26 20 22 8 22 0 30 0 40z" fill="#2fa04a"/>
<path d="M-20-6C-22-22-10-30 0-28c10-2 22 6 20 22-2 14-12 20-20 20S-18 8-20-6z" fill="${c}"/><path d="M-20-6C-12-14-4-10 0 0 4-10 12-14 20-6 18 8 8 14 0 14S-18 8-20-6z" fill="${d}"/><path d="M-9-17c4-7 14-7 17 0 1 6-7 9-11 6-3-3 1-7 4-5" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/></g></g>`;
const spark = (x: number, y: number, s: number, wait: number) => `<path class="gm-spark" style="animation-delay:${wait}s" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="#fff"/>`;
const fly = (x: number, y: number, c: string, wait: number) => `<g transform="translate(${x} ${y})"><g class="gm-fly" style="animation-delay:${wait}s"><path d="M0 0C-14-16-22-6-14 2-20 10-8 14 0 2 8 14 20 10 14 2 22-6 14-16 0 0z" fill="${c}"/><path d="M0-4v10" stroke="#40102a" stroke-width="2.500" stroke-linecap="round"/></g></g>`;

const DAY = `<defs><linearGradient id="gm-sky" x2="0" y2="1"><stop stop-color="#ff7eb3"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#ffe680"/></linearGradient></defs><rect width="300" height="190" fill="url(#gm-sky)"/>
<g transform="translate(150 118)"><g class="gm-rays">${Array.from({ length: 12 }, (_, i) => `<path d="M0 0L-14-190H14z" fill="#fff7b0" opacity=".5" transform="rotate(${i * 30})"/>`).join("")}</g><circle r="44" fill="#fff3a0"/><circle r="35" fill="#ffd21f"/></g>
<path d="M0 146Q70 112 150 142T300 132V190H0z" fill="#58b368"/><path d="M0 164Q90 138 170 162T300 156V190H0z" fill="#2f9150"/>`;
const NIGHT = `<defs><linearGradient id="gm-sky" x2="0" y2="1"><stop stop-color="#1b1446"/><stop offset="1" stop-color="#7b3fa0"/></linearGradient></defs><rect width="300" height="190" fill="url(#gm-sky)"/>
<path d="M170 84a38 38 0 1 1-34-54 30 30 0 1 0 34 54z" fill="#ffe680"/><path d="M0 154Q80 126 160 150T300 142V190H0z" fill="#2c1c5e"/>`;

/** The greeting follows the clock. Past midnight is already morning for an Indian father. */
export const greeting = (now = new Date()): HTMLElement => {
  const h = now.getHours(), night = h >= 21, text = night ? "Good Night" : h < 12 ? "Good Morning" : h < 16 ? "Good Afternoon" : "Good Evening";
  const pic = el("div", { className: "gm" + (night ? " night" : ""), role: "img", "aria-label": `${text} picture with roses` });
  pic.innerHTML = `<svg viewBox="0 0 300 190" aria-hidden="true">${night ? NIGHT : DAY}${rose(34, 138, 1.05)}${rose(68, 156, 0.72, "#ff6fa5", "#d63b78")}${rose(268, 138, 1.05)}${rose(234, 156, 0.72, "#ffd23f", "#e09a00")}
${night ? "" : fly(66, 74, "#8a4fff", 0) + fly(246, 82, "#00a6d6", 0.500)}${spark(40, 34, 11, 0)}${spark(262, 28, 13, 0.600)}${spark(226, 60, 8, 1.100)}${spark(88, 100, 8, 1.500)}${spark(150, 16, 9, 0.300)}</svg>`;
  pic.append(el("b", { className: "gm-text" }, text), el("i", { className: "gm-deep" }, DEEP[now.getDay()]), el("span", { className: "gm-tag" }, "GIF"));
  return pic;
};
