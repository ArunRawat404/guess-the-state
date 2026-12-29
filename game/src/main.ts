import { startGame } from "./game.ts";
import comic from "./skins/comic.ts";

document.documentElement.dataset.skin = "comic";
startGame(comic, "");
document.body.hidden = false;
