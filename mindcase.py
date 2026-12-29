#!/usr/bin/env python3
"""Small Mindcase API client. Reads the key from .env and never prints it.

  python3 mindcase.py set-key                       save your key (hidden prompt), then check it
  python3 mindcase.py balance                       remaining credit
  python3 mindcase.py search "coffee shops" [n]     find an API (no key needed)
  python3 mindcase.py schema google-maps/places     an API's inputs and price (no key needed)
  python3 mindcase.py run google-maps/places '{"keywords": "coffee", "maxResults": 5}'   (costs credit)
"""
import getpass, json, os, sys, time, uuid
import urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = "https://api.mindcase.co/v1"
ENV = Path(__file__).resolve().parent / ".env"
NAME = "MINDCASE_API_KEY"
FAILED = ("failed", "cancelled", "rejected_balance")


class MindcaseError(RuntimeError):
    pass


def load_key():
    key = os.environ.get(NAME, "").strip()
    if not key and ENV.exists():
        for line in ENV.read_text().splitlines():
            if line.strip().startswith(NAME + "="):
                key = line.split("=", 1)[1].strip().strip("'\"")
    if not key:
        raise MindcaseError("No API key saved. Run: python3 mindcase.py set-key")
    return key


def request(method, path, query=None, body=None, auth=True, headers=None, timeout=90):
    url = API + path + ("?" + urllib.parse.urlencode(query) if query else "")
    h = {"Accept": "application/json", "User-Agent": "mindcase-client/1.0", **(headers or {})}
    if auth:
        h["Authorization"] = "Bearer " + load_key()
    data = None
    if body is not None:
        data, h["Content-Type"] = json.dumps(body).encode(), "application/json"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data, h, method=method), timeout=timeout) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        try:
            err = json.load(e).get("error") or {}
        except ValueError:
            err = {}
        raise MindcaseError(f"HTTP {e.code} {err.get('code', '')}: {err.get('message', e.reason)} "
                            f"{json.dumps(err['details']) if err.get('details') else ''}".strip()) from None
    except urllib.error.URLError as e:
        raise MindcaseError(f"Could not reach Mindcase: {e.reason}") from None


def run(api_id, params, poll=2.0, timeout=600):
    """Run an API and return the finished job, with its rows in job["data"]."""
    job = request("POST", f"/data/{api_id}/run", {"wait": "true"}, {"params": params},
                  headers={"Idempotency-Key": str(uuid.uuid4())})
    deadline = time.time() + timeout
    while job.get("status") != "completed" or job.get("truncated"):
        if job.get("status") in FAILED:
            raise MindcaseError(job.get("error") or job["status"])
        if time.time() > deadline:
            raise MindcaseError(f"Timed out waiting for job {job['job_id']}")
        if job.get("status") != "completed":
            time.sleep(poll)
        job = request("GET", f"/jobs/{job['job_id']}/results")
        if job.get("status") == "completed":
            break
    return job


def set_key():
    key = getpass.getpass("Paste your Mindcase API key (it stays hidden), then press Enter: ").strip()
    if not key.startswith("mk_") or any(c.isspace() for c in key):
        raise MindcaseError("That doesn't look like a Mindcase key (it should start with mk_). Nothing was saved.")
    fd = os.open(ENV, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(f"{NAME}={key}\n")
    os.chmod(ENV, 0o600)
    print(f"Saved to {ENV} (only your user can read it). Checking it...")
    print(json.dumps(request("GET", "/balance"), indent=2))


def main(argv):
    cmd, args = (argv[0] if argv else ""), argv[1:]
    if cmd == "set-key":
        return set_key()
    if cmd == "balance":
        out = request("GET", "/balance")
    elif cmd == "search" and args:
        out = request("GET", "/data/search", {"q": args[0], "limit": args[1] if len(args) > 1 else 5}, auth=False)
    elif cmd == "schema" and args:
        out = request("GET", f"/data/{args[0]}", auth=False)
    elif cmd == "run" and len(args) == 2:
        out = run(args[0], json.loads(args[1]))
    else:
        sys.exit(__doc__)
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except MindcaseError as e:
        sys.exit(f"Error: {e}")
