// After the build: makes one small page and one picture for every score, state and theme, so a shared link shows uncle ji
// (/s/) or the family chat (/f/) in WhatsApp. They are plain files, so they cost nothing to serve.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import wawoff2 from "wawoff2";
import { STATES } from "../src/states.ts";
import { titleOf } from "../src/logic.ts";
import { familyResult } from "../src/skins/family-card.ts";
import { comicCard, resultCard } from "../src/skins/comic-card.ts";

const page = readFileSync("dist/index.html", "utf8");
const site = page.match(/og:image" content="(https?:\/\/[^"]+)\/share\.png"/)?.[1];
if (!site) throw new Error("The share picture address is missing from index.html");
const host = new URL(site).host.toUpperCase();
const font = async (path: string, name: string) => {
  const out = `node_modules/.${name}.ttf`;
  writeFileSync(out, Buffer.from(await wawoff2.decompress(readFileSync(`node_modules/@fontsource/${path}-normal.woff2`))));
  return out;
};
const fontFiles = [await font("lilita-one/files/lilita-one-latin-400", "lilita"), await font("hind/files/hind-latin-700", "hind")];
const png = (svg: string) => new Resvg(svg, { font: { fontFiles, loadSystemFonts: false } }).render().asPng();
const swap = (html: string, prop: string, value: string) => {
  const out = html.replace(new RegExp(`(property="${prop}" content=")[^"]*`), (_, a: string) => a + value.replace(/&/g, "&amp;"));
  if (out === html) throw new Error("Could not set " + prop);
  return out;
};

// Each theme can also be opened directly, at /comic and /family.
for (const t of ["comic", "family"]) { mkdirSync(`dist/${t}`, { recursive: true }); writeFileSync(`dist/${t}/index.html`, page); }

writeFileSync("dist/share.png", png(comicCard(["REAL NEWS.", "WHICH STATE?"], "UNCLE JI IS JUDGING YOU", null, host)));
let n = 0;
for (const [dir, draw] of [["s", resultCard], ["f", familyResult]] as const)
  for (const [code, name] of Object.entries(STATES)) for (let score = 0; score <= 5; score++) {
    const id = `${dir}/${score}-${code}`;
    mkdirSync(`dist/${id}`, { recursive: true });
    writeFileSync(`dist/${id}.png`, png(draw(score, name, "", host)));
    let html = swap(page, "og:title", `I'm ${titleOf(score).full}. What are you?`);
    html = swap(html, "og:image", `${site}/${id}.png`);
    writeFileSync(`dist/${id}/index.html`, html);
    n++;
  }
console.log(`${n} share pages written for ${site}`);
