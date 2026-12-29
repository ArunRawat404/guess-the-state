// Helpers for the share pictures. The same drawings make the link previews (at build time) and the picture players save.
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Largest type size that keeps a line inside a width. "wide" is how wide the average letter is in that font. */
export const fit = (s: string, width: number, max: number, wide = 0.475) => Math.min(max, Math.floor(width / (s.length * wide)));

const fontCss = (family: string, url: string) => fetch(url).then((r) => r.blob()).then((b) => new Promise<string>((done) => {
  const r = new FileReader();
  r.onload = () => done(`@font-face{font-family:"${family}";src:url(${r.result as string})}`);
  r.readAsDataURL(b);
}));

export const cardPng = async (draw: (fontCss: string) => string, family: string, fontUrl: string): Promise<Blob> => {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(draw(await fontCss(family, fontUrl)));
  await img.decode();
  const c = document.createElement("canvas");
  c.width = 1200; c.height = 630;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  await new Promise((r) => setTimeout(r, 120)); // Safari paints the embedded font only on the second draw
  g.drawImage(img, 0, 0);
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/png"));
};

/** Splits a line into rows of roughly equal length, for speech bubbles and signs. */
export const rows = (s: string, most: number): string[] => {
  const n = Math.ceil(s.length / most), out: string[] = [""];
  for (const w of s.split(" ")) {
    const cur = out[out.length - 1];
    if (cur && out.length < n && cur.length + w.length / 2 > s.length / n) out.push(w); else out[out.length - 1] = cur ? cur + " " + w : w;
  }
  return out;
};
export const textRows = (lines: string[], x: number, mid: number, size: number, attrs: string, leading = 1.12) =>
  lines.map((l, i) => `<text x="${x}" y="${mid + size * 0.34 + (i - (lines.length - 1) / 2) * size * leading}" font-size="${size}" ${attrs}>${esc(l)}</text>`).join("");
