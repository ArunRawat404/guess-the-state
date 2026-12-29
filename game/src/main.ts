// Picks the look. Comic and family chat are two themes of one game, and the button at the top swaps them.
// A shared link opens in the sender's theme: /s/ is comic, /f/ is family. New visitors get one at random, so we can compare them.
import { startGame, store, type Skin, type Theme } from "./game.ts";
import { faceSvg } from "./skins/family-faces.ts";
import { uncleSvg } from "./skins/comic-card.ts";

const load = async (t: Theme): Promise<Skin> => (t === "comic" ? await import("./skins/comic.ts") : await import("./skins/family.ts")).default;

const linked: Theme | null = /^\/(f|family)(\/|$)/.test(location.pathname) ? "family" : /^\/(s|comic)(\/|$)/.test(location.pathname) ? "comic" : null;
const saved = store.get<string>("theme", "");
const theme: Theme = linked ?? (saved === "comic" || saved === "family" ? saved : Math.random() < 0.5 ? "comic" : "family");

document.documentElement.dataset.skin = theme;
startGame({
  skin: await load(theme), theme, fromLink: !!linked, load,
  icon: { comic: `<svg viewBox="22 0 180 180">${uncleSvg("idle")}</svg>`, family: faceSvg("Mummy") },
  label: { comic: "Comic", family: "Chat" },
});
document.body.hidden = false;
