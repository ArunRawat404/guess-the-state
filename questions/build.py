#!/usr/bin/env python3
"""Turn rounds.txt and verified.json into the game's questions: game/src/questions.json.  python3 questions/build.py"""
import json, random, re
from pathlib import Path

from verify import PLACES

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "game" / "src" / "questions.json"
FAMILY = {"Fufaji", "Bua", "Mummy", "Papa", "Chotu"}


def main():
    good = [q for q in json.loads((HERE / "verified.json").read_text()) if q["ok"]]
    lines = [l for l in (HERE / "rounds.txt").read_text().splitlines() if l.strip() and not l.startswith("#")]
    # A question keeps its option order once it is in the game. Saved games and open pages remember answers by position.
    order = {q["u"]: q["o"] for r in json.loads(OUT.read_text()) for q in r} if OUT.exists() else {}
    questions, used = [], set()
    for n, line in enumerate(lines):
        level, key, wrong, *joke = (x.strip() for x in line.split(" | "))
        hits = [q for q in good if key.lower() in q["text"].lower().replace('"', "'")]
        if len(hits) != 1 or hits[0]["text"] in used: raise SystemExit(f"{key!r} matches {len(hits)} headlines, or is used twice")
        q, wrong = hits[0], wrong.split()
        used.add(q["text"])
        options = [q["state"], *wrong]
        if len(set(options)) != 4 or level not in "EMW": raise SystemExit(f"Check the level and the wrong states for {key!r}")
        if joke and joke[0].split(":")[0] not in FAMILY: raise SystemExit(f"Who says the joke for {key!r}?")
        leak = re.search(rf"\b(?:{PLACES[q['state']]})\b", re.sub(r"\[\[.*?\]\]", " ", q["text"] + " " + "".join(joke)))
        if leak: raise SystemExit(f"{leak[0]!r} gives the answer away. Hide it with [[ ]] in picks.txt: {q['text']}")
        kept = order.get(q["url"], [])
        if set(kept) == set(options): options = kept
        else: random.Random(f"{q['text']}{n}").shuffle(options)
        questions.append({"t": q["text"], "s": q["state"], "o": options, "p": q["source"].split(" | ")[0], "u": q["url"], "d": (q["date"] or "")[:7], "l": level, **({"j": joke[0]} if joke else {})})
    rounds = [questions[i:i + 5] for i in range(0, len(questions), 5)]
    for i, r in enumerate(rounds, 1):
        if len(r) != 5 or len({q["s"] for q in r}) != 5: raise SystemExit(f"Round {i} needs five headlines from five different states")
    OUT.write_text(json.dumps(rounds, ensure_ascii=False, separators=(",", ":")))
    levels = "".join(q["l"] for q in questions)
    spots = [[q["o"].index(q["s"]) for q in questions].count(k) for k in range(4)]
    print(f"{len(rounds)} rounds, {len(questions)} questions. Easy {levels.count('E')}, medium {levels.count('M')}, weird {levels.count('W')}. Unused headlines: {len(good) - len(used)}")
    print("right answer is in each position this often:", spots)


if __name__ == "__main__":
    main()
