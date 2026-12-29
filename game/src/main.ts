// Picks the look: the comic at "/", the family chat at "/family".
import { startGame } from "./game.ts";

const family = /^\/family(\/|$)/.test(location.pathname);
document.documentElement.dataset.skin = family ? "family" : "comic";
startGame((family ? await import("./skins/family.ts") : await import("./skins/comic.ts")).default, family ? "/family" : "");
document.body.hidden = false;
