#!/usr/bin/env python3
"""Match picks.txt to the collected headlines, open each article, and check that it names the state.

Writes questions/verified.json. Re-running only re-checks picks that have not passed yet.  python3 questions/verify.py
"""
import concurrent.futures as cf, html, json, re, subprocess, urllib.parse
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "verified.json"
PLACES = {  # words that prove an article is about the state
    "AP": "Andhra", "AR": "Arunachal", "AS": "Assam|Guwahati", "BR": "Bihar", "CG": "Chhattisgarh|Bilaspur|Raipur", "DL": "Delhi", "GA": "Goa",
    "GJ": "Gujarat|Surat", "HR": "Haryana", "HP": "Himachal|Shimla", "JK": "Kashmir|J&K|Jammu", "JH": "Jharkhand|Ranchi", "KA": "Karnataka|Bengaluru",
    "KL": "Keralam?|Kochi", "MP": "Madhya Pradesh|Ujjain|Khandwa", "MH": "Maharashtra|Nashik|Solapur", "MN": "Manipur|Imphal", "ML": "Meghalaya",
    "MZ": "Mizoram|Aizawl", "NL": "Nagaland", "OD": "Odisha|Bolangir", "PB": "Punjab|Jalandhar|Patiala", "RJ": "Rajasthan|Jaipur", "SK": "Sikkim",
    "TN": "Tamil Nadu", "TG": "Telangana|Hyderabad", "TR": "Tripura", "UP": "Uttar Pradesh|\\bUP\\b|Meerut", "UK": "Uttarakhand", "WB": "Bengal|Kolkata"}
norm = lambda s: re.sub(r"\W+", "", s.lower())


def collected():
    rows = [r for v in json.loads((HERE / "raw.json").read_text()).values() for r in v]
    sample = HERE.parent / "data" / "headline-sample.json"  # a few early ones, if they are still on this computer
    return rows + (json.loads(sample.read_text()) if sample.exists() else [])


def check(p):
    r = subprocess.run(["curl", "-sSL", "-m", "14", "--compressed", "-A", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143 Safari/537.36",
                        "-w", "\n@@%{http_code} %{url_effective}", p["link"]], capture_output=True, text=True, errors="replace")
    body, _, tail = r.stdout.rpartition("\n@@")
    code, _, url = tail.partition(" ")
    m = re.search(r'URL=\'?([^"\'>]+)', body[:3000]) if "google.com/url" in url else None
    if m and not p.get("hop"):
        return check({**p, "link": html.unescape(m.group(1)), "hop": 1})
    text = html.unescape(re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", body, flags=re.S | re.I))
    p.update(url=url, status=code, mentions=len(re.findall(PLACES[p["state"]], text)))
    words = [w for w in re.findall(r"[a-z]{5,}", p["text"].lower())]
    p["match"] = round(sum(w in text.lower() for w in words) / max(len(words), 1), 2)
    p["ok"] = code == "200" and p["mentions"] >= 2 and p["match"] >= 0.7 and "google.com" not in urllib.parse.urlparse(url).netloc
    p["basis"] = "article"
    if code == "403" and "google.com" not in url and re.search(PLACES[p["state"]], p["title"]):
        p.update(ok=True, basis="headline")  # publisher blocks automated reading, but its own headline names the place
    return p


if __name__ == "__main__":
    rows, done = collected(), {}
    if OUT.exists():
        done = {q["text"]: q for q in json.loads(OUT.read_text()) if q["ok"]}
    picks = []
    for line in (HERE / "picks.txt").read_text().splitlines():
        if not line.strip() or line.startswith("#"): continue
        state, text = (x.strip() for x in line.split(" | ", 1))
        plain = text.replace("[[", "").replace("]]", "")
        hit = next((r for r in rows if norm(plain) in norm(r["title"] or "")), None)
        if not hit: print("NO MATCH:", state, plain); continue
        picks.append(done.get(text) or {"state": state, "text": text, "title": hit["title"], "source": hit["source"], "date": hit["publishedAt"], "link": hit["articleUrl"]})
    with cf.ThreadPoolExecutor(16) as pool:
        res = list(pool.map(lambda p: p if p.get("ok") else check(p), picks))
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1))
    print(f"{sum(q['ok'] for q in res)} of {len(res)} confirmed automatically")
    for q in res:
        if not q["ok"]: print(f"CHECK {q['state']} http={q['status']} mentions={q['mentions']} match={q['match']} {q['text'][:70]} | {q['url'][:110]}")
