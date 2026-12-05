"""Seed the Worker's KV cache with Nairobi Securities Exchange data.

AFX publishes the NSE board and a close-only daily series per counter, but the
origin is slow (several seconds per request) and Cloudflare's egress sometimes
times out on a cold fetch. This script reads both from a machine with a good
connection and writes them to the WORKSPACE KV namespace, so `/api/history`,
`/api/quotes` and `/api/overview` answer Nairobi symbols instantly.

    CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
        .venv/bin/python scripts/seed-nse-cache.py

Re-run it whenever the board looks stale (the Worker also refreshes individual
counters on demand when a key is missing).
"""

import calendar
import json
import os
import re
import sys
import time
import subprocess
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app

BASE = "https://afx.kwayisi.org"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    )
}
BOARD_RE = re.compile(
    r'<a href=https://afx\.kwayisi\.org/nse/([a-z0-9]+)\.html title="([^"]+)">([A-Z0-9]+)</a>'
    r"<td><a [^>]*>[^<]+</a><td>([\d,]*)<td>([\d.,]*)<td(?: class=(?:hi|lo))?>([+-]?[\d.,]*)"
)
CHART_RE = re.compile(r'\[d\("(\d{4}-\d{2}-\d{2})"\),([\d.]+)\]')

NS_ID = os.environ.get("KV_NAMESPACE_ID", "e93f9179e8cc42599ceaab69d4e9cd69")
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "")
TOKEN = os.environ.get("CLOUDFLARE_API_TOKEN", "")


def fetch(path, attempts=4):
    """curl rather than urllib: this sandbox denies Python's socket calls."""
    url = f"{BASE}{path}"
    for attempt in range(attempts):
        result = subprocess.run(
            ["curl", "-sS", "-m", "45", "-A", HEADERS["User-Agent"], url],
            capture_output=True,
            text=True,
        )
        if result.returncode == 0 and result.stdout:
            return result.stdout
        if attempt == attempts - 1:
            raise RuntimeError(f"GET {path} failed: {result.stderr.strip()}")
        print(f"  retry {attempt + 1} {path}: {result.stderr.strip()}", file=sys.stderr)
        time.sleep(2 * (attempt + 1))
    return ""


def nse_tickers():
    return [symbol for symbol, _, exchange, _ in app.STATIC_INSTRUMENTS if exchange == "NSE"]


def board_quotes(html):
    quotes = {}
    for match in BOARD_RE.finditer(html):
        slug, raw_name, ticker, volume, raw_price, raw_change = match.groups()
        price = float(raw_price.replace(",", "")) if raw_price else None
        if price is None:
            continue
        change = float(raw_change.replace(",", "")) if raw_change else None
        previous = round(price - change, 6) if change is not None else None
        quotes[ticker] = {
            "slug": slug,
            "name": raw_name.replace("&amp;", "&"),
            "price": price,
            "change": change,
            "previousClose": previous,
            "changePct": round(change / previous * 100, 3) if previous else None,
            "volume": int(volume.replace(",", "") or 0),
        }
    return quotes


def closes(ticker):
    script = fetch(f"/chart/nse/{ticker.lower()}")
    rows = []
    for match in CHART_RE.finditer(script):
        day, price = match.groups()
        year, month, date = (int(part) for part in day.split("-"))
        rows.append([calendar.timegm((year, month, date, 0, 0, 0, 0, 0, 0)) * 1000, float(price)])
    return rows


def kv_put(key, value, ttl):
    if not TOKEN or not ACCOUNT:
        raise SystemExit("CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required.")
    url = (
        f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/storage/kv/namespaces/{NS_ID}"
        f"/values/{urllib.parse.quote(key, safe='')}?expiration_ttl={ttl}"
    )
    result = subprocess.run(
        [
            "curl", "-sS", "-m", "30", "-X", "PUT",
            "-H", f"Authorization: Bearer {TOKEN}",
            "-H", "Content-Type: text/plain",
            "--data-binary", "@-",
            url,
        ],
        input=value,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0 or '"success":true' not in result.stdout.replace(" ", ""):
        raise RuntimeError(f"KV PUT {key} failed: {result.stdout[:200]} {result.stderr[:200]}")


def main():
    print("reading the NSE board…")
    html = fetch("/nse/")
    quotes = board_quotes(html)
    print(f"  {len(quotes)} quotes")
    kv_put("nse:board", json.dumps({"savedAt": int(time.time() * 1000), "quotes": quotes}), 86400)

    tickers = nse_tickers()
    print(f"reading {len(tickers)} daily series…")

    def one(symbol):
        ticker = symbol.replace(".NR", "")
        rows = closes(ticker)
        if not rows:
            print(f"  {ticker}: no history", file=sys.stderr)
            return 0
        kv_put(f"nse:closes:{ticker}", json.dumps(rows), 604800)
        return 1

    with ThreadPoolExecutor(max_workers=4) as pool:
        written = sum(pool.map(one, tickers))
    print(f"wrote {written}/{len(tickers)} series to KV")


if __name__ == "__main__":
    main()
