// The family, drawn as small round pictures. Each one is a few shapes in a 48 by 48 box.
export type Member = "Fufaji" | "Bua" | "Mummy" | "Papa" | "Chotu";
const INK = "#2b0a17", SKIN = "#c98555", line = `stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
const eyes = `<circle cx="20" cy="24" r="1.7" fill="${INK}"/><circle cx="28" cy="24" r="1.7" fill="${INK}"/>`;
const glasses = `<circle cx="19.4" cy="24" r="4.2" fill="#fff" ${line}/><circle cx="28.6" cy="24" r="4.2" fill="#fff" ${line}/><circle cx="19.6" cy="24" r="1.5" fill="${INK}"/><circle cx="28.4" cy="24" r="1.5" fill="${INK}"/>`;
const smile = `<path d="M20 30.5q4 3.4 8 0" fill="none" ${line}/>`, bindi = '<circle cx="24" cy="17.4" r="1.5" fill="#d50032"/>';
const tache = (c: string) => `<path d="M24 28.4c-3.4-2.6-7-1.6-9.4 1.8 3.4 1.6 6.8 1.2 9.4-.6 2.6 1.8 6 2.2 9.4.6-2.4-3.4-6-4.4-9.4-1.8z" fill="${c}" stroke="${INK}" stroke-width="1"/>`;
const head = `<circle cx="13.4" cy="24.5" r="2.7" fill="${SKIN}" ${line}/><circle cx="34.6" cy="24.5" r="2.7" fill="${SKIN}" ${line}/><path d="M13.6 21c0-8 4.6-11.6 10.4-11.6S34.4 13 34.4 21c0 9-4.4 14.6-10.4 14.6S13.6 30 13.6 21z" fill="${SKIN}" ${line}/>`;
const body = (c: string) => `<path d="M4 50c0-11 9-14 20-14s20 3 20 14z" fill="${c}" ${line}/>`;
const SHORT = `<path d="M13 21c-1.6-9 4-13.4 11-13.4S36.600 12 35 21c-1.400-3.600-3.400-5.400-5.600-6-4 1-9 .8-12-.8-2 1.400-3.600 3.600-4.400 6.800z" fill="${INK}"/>`;
const PARTED = `<path d="M12.800 23c-1.400-10 4-15 11.200-15s12.600 5 11.200 15c-1.600-5-5.200-8.600-11.200-10.600-6 2-9.600 5.600-11.200 10.600z" fill="${INK}"/>`;

const DRAW: Record<Member, [string, string]> = {
  Fufaji: ["#cbb7ff", body("#fff") + head + `<path d="M13 24c-1.800-5-.8-8.600 1.800-11M35 24c1.800-5 .8-8.600-1.800-11" fill="none" stroke="${INK}" stroke-width="5.600" stroke-linecap="round"/><path d="M13 24c-1.800-5-.8-8.600 1.800-11M35 24c1.800-5 .8-8.600-1.800-11" fill="none" stroke="#f1ecf5" stroke-width="3" stroke-linecap="round"/>` + glasses + tache("#f1ecf5")],
  Bua: ["#ffc08a", `<circle cx="24" cy="6.500" r="5" fill="${INK}"/>` + body("#ff7a1a") + head + PARTED + bindi + glasses + smile + '<circle cx="13" cy="29.500" r="2" fill="#ffc93c"/><circle cx="35" cy="29.500" r="2" fill="#ffc93c"/>'],
  Mummy: ["#ffb3cd", `<path d="M10 38c-2-20 2-31 14-31s16 11 14 31z" fill="${INK}"/>` + body("#e0246a") + head + PARTED + bindi + eyes + smile],
  Papa: ["#a5dcf0", body("#2f7fb8") + head + SHORT + eyes + tache(INK)],
  Chotu: ["#b6ecb0", body("#ffc93c") + head + `<path d="M12.800 20l-1.400-7 4.600 1.600L17 6.500l5 4.500 3-6 3.500 6 5-3.500.4 6.500 3.400.4-2.300 5.600c-3-4-7-5-11-4.400-4.400-.4-8 1-10.800 4.400z" fill="${INK}"/>` + eyes + `<path d="M19 29.500h10c0 4-2 5.500-5 5.500s-5-1.500-5-5.500z" fill="#fff" ${line}/>`],
};
export const faceSvg = (who: Member) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="${DRAW[who][0]}"/>${DRAW[who][1]}</svg>`;
/** The same picture as a circle inside a bigger drawing. */
export const faceAt = (who: Member, x: number, y: number, size: number) =>
  `<clipPath id="face"><circle cx="24" cy="24" r="24"/></clipPath><g transform="translate(${x} ${y}) scale(${size / 48})" clip-path="url(#face)"><rect width="48" height="48" fill="${DRAW[who][0]}"/>${DRAW[who][1]}</g>`;
