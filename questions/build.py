#!/usr/bin/env python3
"""Turn verified.json into game rounds: game/src/questions.json.  python3 questions/build.py

Each round has 5 headlines from 5 different states. Rounds already published keep their number and content,
because challenge links point at them.
"""
import json, random, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "game" / "src" / "questions.json"
REGION = {"north": "DL HR HP JK PB RJ UK UP LA CH", "centre": "BR CG JH MP OD WB UP", "west": "GA GJ MH RJ MP", "south": "AP KA KL TN TG PY", "ne": "AR AS MN ML MZ NL SK TR"}
REGION = {k: v.split() for k, v in REGION.items()}
NAMES = {"DL": "Delhi", "BR": "Bihar", "GJ": "Gujarat", "KL": "Kerala", "MZ": "Mizoram"}
CONFUSING = {"Just Trust And QR": ["MZ", "NL"], "All-Women Market": ["ML", "NL"]}  # other states with a similar true story
FIRST = [["tie tower worker", "Mutton That Won't Cook", "Dogs own 165", "meals prepared in one kitchen", "Scorpio On The Roof"],
         ["throws almonds", "Ronaldo Fans", "Climbs Tree And Showers", "Fist-Fight Holi", "people call each other"]]

# The funniest ones. Each opens its round, because the first headline decides whether people stay.
HOT = ["crocodile on his shoulder", "'Dubai, UAE'", "man in a dog suit", "smash 55 phones", "'Astronauts' land", "300 guards to jump", "pillow seller", "'Child Support'",
       "759 crore", "Falls Asleep While", "Monkey drinks alcohol", "bear trick", "quietly returns it", "DNA test", "turns 1-yr younger", "bathes on roof", "costliest mango",
       "ladoos melt", "Buffalo Gets Cake", "Remember A Ram", "Messi", "release puppies", "stone elephant", "desi jugaad", "face-scan", "Basanti"]
heat = lambda q: next((i for i, k in enumerate(HOT) if k.lower() in q["text"].lower()), 99)


def options(q, rng):
    s, text = q["state"], re.sub(r"\[\[.*?\]\]", "", q["text"])
    avoid = {s} | {c for c, n in NAMES.items() if n in text} | {c for k, v in CONFUSING.items() if k in q["text"] for c in v}
    near = sorted({c for r in REGION.values() if s in r for c in r} - avoid - {"LA", "CH", "PY"})
    far = sorted({c for r in REGION.values() for c in r} - avoid - set(near) - {"LA", "CH", "PY"})
    out = [s] + rng.sample(near, 2) + rng.sample(far, 1)
    rng.shuffle(out)
    return out


def main():
    good = [q for q in json.loads((HERE / "verified.json").read_text()) if q["ok"]]
    rounds = json.loads(OUT.read_text()) if OUT.exists() else []
    used = {q["t"] for r in rounds for q in r}
    pool = [q for q in good if q["text"] not in used]
    rng = random.Random(404 + len(rounds))
    make = lambda q: {"t": q["text"], "s": q["state"], "o": options(q, rng), "p": q["source"].split(" | ")[0], "u": q["url"], "d": (q["date"] or "")[:7]}
    if not rounds:
        for keys in FIRST:
            qs = [next(q for q in pool if k in q["text"]) for k in keys]
            pool = [q for q in pool if q not in qs]
            rounds.append([make(q) for q in qs])
    rng.shuffle(pool)
    while True:
        by = {}
        for q in pool: by.setdefault(q["state"], []).append(q)
        if len(by) < 5: break
        states = sorted(by, key=lambda s: (-len(by[s]), rng.random()))[:5]  # states with most left go first, so none pile up
        qs = [by[s][0] for s in states]
        top = min((q for q in pool if q["state"] in states), key=heat)  # one strong opener per round
        qs = [top] + [q for q in qs if q["state"] != top["state"]]
        pool = [q for q in pool if q not in qs]
        rounds.append([make(q) for q in qs])
    OUT.write_text(json.dumps(rounds, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(rounds)} rounds, {sum(map(len, rounds))} questions, {len(pool)} left over, {OUT.stat().st_size / 1024:.0f} KB")
    print("states covered:", len({q['s'] for r in rounds for q in r}))


if __name__ == "__main__":
    main()
