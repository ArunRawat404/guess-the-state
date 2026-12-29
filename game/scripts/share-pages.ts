// After the build: makes one small page and one picture for every score and state, so a shared link shows
// uncle ji and "AMIT GETS 2 OUT OF 5. KERALA'S COMIC SIDEKICK" in WhatsApp. They are plain files, so they cost nothing to serve.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import wawoff2 from "wawoff2";
import { STATES } from "../src/states.ts";
import { comicCard, lines, resultCard, uncleSvg } from "../src/skins/comic-card.ts";

const page = readFileSync("dist/index.html", "utf8");
const site = page.match(/og:image" content="(https?:\/\/[^"]+)\/share\.png"/)?.[1];
if (!site) throw new Error("The share picture address is missing from index.html");
const host = new URL(site).host.toUpperCase();
const ttf = Buffer.from(await wawoff2.decompress(readFileSync("node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2")));
writeFileSync("node_modules/.lilita.ttf", ttf);
const png = (svg: string) => new Resvg(svg, { font: { fontFiles: ["node_modules/.lilita.ttf"], loadSystemFonts: false, defaultFontFamily: "Lilita One" } }).render().asPng();
const swap = (html: string, prop: string, value: string) => {
  const out = html.replace(new RegExp(`(property="${prop}" content=")[^"]*`), (_, a: string) => a + value.replace(/&/g, "&amp;"));
  if (out === html) throw new Error("Could not set " + prop);
  return out;
};

// The family chat has its own address.
mkdirSync("dist/family", { recursive: true });
writeFileSync("dist/family/index.html", page);

// The browser tab icon is uncle ji's face.
writeFileSync("dist/favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224"><rect width="224" height="224" rx="44" fill="#ffe500"/><g transform="translate(6 14) scale(.95)">${uncleSvg("idle")}</g></svg>`);
writeFileSync("dist/share.png", png(comicCard(["REAL NEWS.", "WHICH STATE?"], "UNCLE JI IS JUDGING YOU", null, host)));
mkdirSync("dist/s", { recursive: true });
let n = 0;
for (const [code, name] of Object.entries(STATES)) for (let score = 0; score <= 5; score++) {
  const id = `${score}-${code}`, text = lines(score, name, "");
  writeFileSync(`dist/s/${id}.png`, png(resultCard(text, score, host)));
  let html = swap(page, "og:title", `${score}/5. ${text[1]}`);
  html = swap(html, "og:description", "Same five real headlines. Guess the state and beat this score.");
  html = swap(html, "og:image", `${site}/s/${id}.png`);
  mkdirSync(`dist/s/${id}`, { recursive: true });
  writeFileSync(`dist/s/${id}/index.html`, html);
  n++;
}
console.log(`${n} share pages written for ${site}`);
