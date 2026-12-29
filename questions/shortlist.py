#!/usr/bin/env python3
"""Print headlines that pass the safety filter, for picking by hand.  python3 questions/shortlist.py [first_search] [last_search]"""
import json, re, sys
from pathlib import Path
raw = json.loads((Path(__file__).resolve().parent / "raw.json").read_text())
BAD = re.compile(r"\b(dead|death|dies|died|kill\w*|murder\w*|rape\w*|suicide|sex\w*|assault\w*|blast|terror\w*|militant\w*|riot\w*|communal|muslim\w*|hindu\w*|christian\w*|church|mosque|caste|dalit\w*|adivasi|bjp|congress|aap|mla|mp's|minister|cm|modi|gandhi|election\w*|poll\w*|protest over|injur\w*|crash\w*|drown\w*|attack\w*|maul\w*|trampl\w*|stampede|lynch\w*|molest\w*|abus\w*|shot|gun|bomb|drug\w*|cocaine|jihad|manipur violence|curfew|custod\w*|torture\w*|body|corpse|minor|girl|infect\w*|rabies|virus|ipl|movie|film|trailer|box office)\b", re.I)
a, b = (int(x) for x in (sys.argv[1:3] or (0, 999)))
seen, n = set(), 0
for i, (q, rows) in enumerate(raw.items()):
    if not a <= i < b: continue
    keep = []
    for r in rows:
        t = " ".join((r["title"] or "").split())
        k = re.sub(r"\W+", "", t.lower())[:40]
        if k in seen or not t.isascii() and re.search(r"[\u0900-\u0dff]", t) or BAD.search(t) or len(t) < 35: continue
        seen.add(k); keep.append(f"{t[:125]} [{r['source']}]")
    if keep: print(f"# {q[:34]}"); print("\n".join(keep)); n += len(keep)
print(n)
