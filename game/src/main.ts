// Picks the look. Comic and family chat are two themes of one game.
// A shared link opens in the sender's theme: /s/ is comic, /f/ is family. New visitors get one at random.
import { startGame, store, type Skin, type Theme } from "./game.ts";

const load = async (t: Theme): Promise<Skin> => (t === "comic" ? await import("./skins/comic.ts") : await import("./skins/family.ts")).default;

const linked: Theme | null = /^\/(f|family)(\/|$)/.test(location.pathname) ? "family" : /^\/(s|comic)(\/|$)/.test(location.pathname) ? "comic" : null;
const saved = store.get<string>("theme", "");
const theme: Theme = linked ?? (saved === "comic" || saved === "family" ? saved : Math.random() < 0.5 ? "comic" : "family");

document.documentElement.dataset.skin = theme;
startGame({
  skin: await load(theme), theme,
});
document.body.hidden = false;
