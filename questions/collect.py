#!/usr/bin/env python3
"""Collect odd Indian headlines from Mindcase's Google News API into questions/raw.json.

  python3 -B questions/collect.py 0 45      run searches 0 to 44 of the list below (about Rs 2 each)

Searches already in raw.json are skipped, so nothing is paid for twice.
"""
import concurrent.futures as cf, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import mindcase

RAW = Path(__file__).resolve().parent / "raw.json"
STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana",
          "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
          "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
          "Uttar Pradesh", "Uttarakhand", "West Bengal"]
THEMES = ["{} village unique tradition OR quirky OR unusual", "{} man unusual protest OR jugaad OR bizarre",
          "{} monkey OR elephant OR goat OR buffalo OR bear quirky viral"]
EXTRA = ["Goa tourists quirky beach rule", "Goa feni OR fish OR poder unusual", "Goa village rain festival Sao Joao well jumping",
         "Kolkata quirky viral tram OR taxi OR sweets", "Kolkata Durga Puja pandal unusual theme", "Bengal village unusual sweet OR train OR football fans",
         "Sikkim unusual rule tourists OR organic OR snow", "Sikkim village quirky record", "Tripura unusual record OR pineapple OR king",
         "Agartala quirky viral", "Mizoram shops without shopkeepers honesty", "Aizawl no honking traffic discipline",
         "Manipur floating OR women market unique", "Nagaland quirky festival chilli OR king village", "Ladakh unusual ice OR village quirky",
         "Puducherry quirky unusual"]
SEARCHES = [t.format(s) for t in THEMES for s in STATES] + EXTRA


def fetch(q):
    try:
        j = mindcase.run("google/news", {"query": q, "maxResults": 10, "timeframe": "1y", "region_language": "IN:en"}, timeout=50)
        return q, j.get("usd_charged") or 0, [{k: r.get(k) for k in ("title", "source", "articleUrl", "publishedAt")} for r in j["data"]]
    except Exception as e:
        return q, 0, str(e)


if __name__ == "__main__":
    raw = json.loads(RAW.read_text()) if RAW.exists() else {}
    a, b = int(sys.argv[1]), int(sys.argv[2])
    todo, spent = [q for q in SEARCHES[a:b] if q not in raw], 0.0
    with cf.ThreadPoolExecutor(20) as pool:
        for q, cost, rows in pool.map(fetch, todo):
            spent += cost
            if isinstance(rows, list):
                raw[q] = rows
            else:
                print("failed:", q, rows)
    RAW.write_text(json.dumps(raw, ensure_ascii=False, indent=1))
    print(f"{len(todo)} searches, {sum(map(len, raw.values()))} headlines saved in total, spent ${spent:.3f} (Rs {spent * 100:.0f})")
