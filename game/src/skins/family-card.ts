// The family chat share picture, as plain SVG text. The page and the build script both use it.
import { esc, fit, rows, textRows } from "../card.ts";
import { titleOf } from "../logic.ts";
import { faceAt, type Member } from "./family-faces.ts";

/** What the family says about each score. */
export const VERDICTS: [Member, string][] = [
  ["Papa", "Papa has left the group."], ["Mummy", "Sharma ji's son got 5 out of 5."], ["Fufaji", "Hamare zamane mein we knew every state."],
  ["Mummy", "Not bad. Now eat something."], ["Papa", "Where did the 1 mark go?"], ["Papa", "Forwarding this to everyone."]];
export const myLine = (n: number, who: string) => (n >= 3 ? `${who || "I"} got ${n}/5. ${titleOf(n).name}!` : `${who ? who + " is" : "I am"} officially ${titleOf(n).full}`);

export const familyCard = (n: number | null, mine: string, who: Member, reply: string, small: string, css = "") => {
  const a = rows(mine, 24), b = rows(reply, 24), size = (l: string[], w: number, most: number) => fit(l.reduce((x, y) => (y.length > x.length ? y : x)), w, most, 0.54);
  const sa = size(a, 800, 76), sb = size(b, 860, 66);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Hind" font-weight="700"><style>${css}</style>
<rect width="1200" height="630" fill="#fbe9da"/><rect width="1200" height="104" fill="#7a1236"/><text x="56" y="70" font-size="50" fill="#fff">Family Group</text><text x="1144" y="68" font-size="${fit(small, 700, 36, 0.62)}" fill="#ffc93c" text-anchor="end">${esc(small)}</text>
<path d="M1160 140v192a10 10 0 0 1-10 10H310a40 40 0 0 1-40-40V180a40 40 0 0 1 40-40z" fill="${n === null || n >= 3 ? "#137a3e" : "#c62828"}"/>${textRows(a, 715, 241, sa, 'fill="#fff" text-anchor="middle"')}
${faceAt(who, 40, 466, 124)}<path d="M190 376v204a10 10 0 0 0 10 10h920a40 40 0 0 0 40-40V416a40 40 0 0 0-40-40z" fill="#fff"/><text x="232" y="432" font-size="38" fill="#c2185b">${who}</text>${textRows(b, 675, 508, sb, 'fill="#2b0a17" text-anchor="middle"', 1.02)}</svg>`;
};
export const familyResult = (n: number, state: string, who: string, site: string, css = "") => familyCard(n, myLine(n, who), VERDICTS[n][0], VERDICTS[n][1], `Team ${state} · ${site}`, css);
