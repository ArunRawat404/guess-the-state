import "@fontsource/hind/latin-400.css";
import "@fontsource/hind/latin-700.css";
import "@fontsource/hind/devanagari-400.css";
import "@fontsource/hind/devanagari-700.css";
import font from "@fontsource/hind/files/hind-latin-700-normal.woff2?url";
import "../style.css";
import "./family.css";
import { esc, fit, rows, textRows } from "../card.ts";
import { dareLine, el, type Ask, type Child, type Skin } from "../game.ts";
import { STATES } from "../states.ts";
import { faceAt, faceSvg, type Member } from "./family-faces.ts";

const SENDERS: Member[] = ["Fufaji", "Bua", "Chotu", "Mummy", "Papa"];
const HOOKS = ["Beta see this 😳", "Good morning 🌹 Also what is this", "bro WHAT 😭", "Read this. Then come and eat.", "This is true. I checked."];
const YES: [Member, (s: string) => string][] = [
  ["Mummy", (s) => `Shabash beta! ${s} 👏`], ["Papa", (s) => `Correct. ${s}. School fees recovered.`], ["Bua", (s) => `${s}! So intelligent. When is the wedding?`],
  ["Chotu", (s) => `ok genius 🙄 yes ${s}`], ["Fufaji", (s) => `${s}. I was about to say the same.`]];
const NO: [Member, (s: string) => string][] = [
  ["Papa", (s) => `It was ${s}. Is this why we paid for tuition?`], ["Chotu", (s) => `😂😂 it was ${s}`], ["Bua", (s) => `${s}, beta. Sharma ji's son got it right.`],
  ["Mummy", (s) => `${s}. Never mind. Eat something.`], ["Fufaji", (s) => `Wrong! ${s}. In our time we knew all this.`]];
const ENDINGS: [Member, string][] = [
  ["Papa", "Papa has left the group."], ["Mummy", "Sharma ji's son got 5 out of 5."], ["Fufaji", "In our time we knew every state."],
  ["Mummy", "Eat something and try again."], ["Papa", "Where did the 1 mark go?"], ["Papa", "Forwarding this to everyone."]];

const face = (who: Member, cls = "face") => { const f = el("span", { className: cls, "aria-hidden": "true" }); f.innerHTML = faceSvg(who); return f; };
/** One message. "more" means the same person's next message follows, so only the last one shows their picture. */
const bubble = (who: Member | null, inside: Child[], cls = "", more = false) => el("div", { className: `msg ${who ? "them" : "me"} ${cls}` },
  who && (more ? el("span", { className: "face none" }) : face(who)), el("div", { className: "bubble" }, ...inside));
const name = (who: Member) => el("b", { className: "who " + who.toLowerCase() }, who);
const chip = (...text: string[]) => el("p", { className: "chip" }, ...text);
const month = (d: string) => new Date(d + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms: number) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const down = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: calm ? "auto" : "smooth" });

// The page header becomes the chat's header: group picture, group name, progress dots.
document.querySelector(".logo")!.replaceChildren(el("span", { className: "group", "aria-hidden": "true" }, face("Mummy"), face("Papa")),
  el("span", {}, el("b", {}, "Family Group 🙏"), el("small", {}, "Guess the State")));

const ask = async (a: Ask, app: HTMLElement) => {
  let chat = app.querySelector<HTMLElement>(".chat");
  if (!chat || a.index === 0) {
    chat = el("div", { className: "chat", "aria-live": "polite" }, a.dare ? dareLine(a.dare) : chip("Fufaji added you"));
    app.replaceChildren(chat);
  }
  app.querySelector(".tray")?.remove();
  const turn = (a.round + a.index) % 5, sender = SENDERS[turn];
  const box = el("div", { className: "tray-box" }, el("p", { className: "prompt" }, "Which state? Tap to reply"),
    el("div", { className: "options" }, ...a.q.o.map((code, n) => el("button", { type: "button", className: "option", onclick: () => void reply(n) }, STATES[code]))));
  // The Mindcase badge covers the right end of this last line, so the text keeps to the left.
  const tray = el("div", { className: "tray" }, box, el("p", { className: "tiny" }, "Real headlines, found with ", el("a", { href: "https://mindcase.co", target: "_blank", rel: "noopener" }, "Mindcase")));

  let done = false;
  const reply = async (n: number) => {
    if (done) return;
    done = true;
    const ok = a.answer(n), s = STATES[a.q.s], [who, say] = (ok ? YES : NO)[turn];
    const mine = bubble(null, [el("p", {}, STATES[a.q.o[n]]), el("span", { className: "react" }, ok ? "❤️ 5" : "😂 4")], ok ? "yes" : "no");
    const typing = bubble(who, [el("p", { className: "typing", "aria-label": "typing" }, el("i", {}), el("i", {}), el("i", {}))]);
    box.querySelectorAll("button").forEach((b, k) => { b.disabled = true; if (k === n) b.classList.add("mine"); });
    chat!.append(mine); await pause(180);
    chat!.append(typing); down(); await pause(620);
    typing.replaceWith(bubble(who, [name(who), el("p", {}, say(s)), a.fact()]));
    const next = el("button", { type: "button", className: "primary", onclick: a.next }, a.last ? "Show the family my score" : "Next forward");
    box.replaceChildren(next, a.source()); down(); next.focus({ preventScroll: true });
  };

  chat.append(chip(a.q.d ? `Real news · ${month(a.q.d)}` : "Real news"),
    bubble(sender, [name(sender), el("small", { className: "fwd" }, "Forwarded many times"), a.headline], "news-msg", true),
    bubble(sender, [el("p", {}, HOOKS[turn])]));
  app.append(tray);
  if (a.index) down(); else scrollTo(0, 0);
};

export default {
  name: "Family Group",
  ask: (a, app) => void ask(a, app),
  head: (n, versus) => [el("div", { className: "chat" }, bubble(null, [el("p", { className: "big" }, `${n}/5`), el("span", { className: "react" }, n >= 3 ? "❤️ 5" : "😂 5")], n >= 3 ? "yes" : "no"),
    ...(versus ? [bubble("Chotu", [name("Chotu"), el("p", {}, versus)])] : [bubble("Bua", [name("Bua"), el("p", {}, "Tell everyone which state you played for.")])]))],
  lines: (n, state, who) => [`${who || "I"} got ${n}/5 for ${state}`, ENDINGS[n][1]],
  flash: (one, two, n) => el("article", { className: "chat shot" }, bubble(null, [el("p", {}, one)], n >= 3 ? "yes" : "no"), bubble(ENDINGS[n][0], [name(ENDINGS[n][0]), el("p", {}, two)])),
  shout: "👨‍👩‍👧‍👦 Family group update:",
  card: {
    family: "Hind", font,
    svg: ([one, two], n, _, site, css) => {
      const a = rows(one, 24), b = rows(two, 24), size = (l: string[]) => fit(l.reduce((x, y) => (y.length > x.length ? y : x)), 800, 76, 0.54);
      const sa = size(a), sb = Math.min(66, size(b));
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Hind" font-weight="700"><style>${css}</style>
<rect width="1200" height="630" fill="#fbe9da"/><rect width="1200" height="104" fill="#7a1236"/><text x="56" y="70" font-size="50" fill="#fff">Family Group</text><text x="1144" y="68" font-size="${fit(site, 640, 36, 0.62)}" fill="#ffc93c" text-anchor="end">${esc(site)}</text>
<path d="M1160 140v192a10 10 0 0 1-10 10H310a40 40 0 0 1-40-40V180a40 40 0 0 1 40-40z" fill="${n >= 3 ? "#137a3e" : "#c62828"}"/>${textRows(a, 715, 241, sa, 'fill="#fff" text-anchor="middle"')}
${faceAt(ENDINGS[n][0], 40, 466, 124)}<path d="M190 376v204a10 10 0 0 0 10 10h920a40 40 0 0 0 40-40V416a40 40 0 0 0-40-40z" fill="#fff"/><text x="232" y="432" font-size="38" fill="#c2185b">${esc(ENDINGS[n][0])}</text>${textRows(b, 675, 508, sb, 'fill="#2b0a17" text-anchor="middle"', 1.02)}</svg>`;
    },
  },
} satisfies Skin;
