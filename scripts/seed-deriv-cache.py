"""Seed Workers KV with Deriv candle history.

Deriv rate limits WebSocket connection attempts per IP, and Cloudflare's shared
egress is frequently throttled, so a cold synthetic chart can come back empty.
The Worker already serves cached candles when the gateway refuses a connection;
this fills that cache from a machine that can reach the feed (the local PyView
data service).

    CF_API_TOKEN=... CF_ACCOUNT_ID=... python3 scripts/seed-deriv-cache.py
"""

from __future__ import annotations

import json
import os
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

LOCAL = os.environ.get("PYVIEW_LOCAL", "http://127.0.0.1:5000")
ACCOUNT = os.environ.get("CF_ACCOUNT_ID", "")
TOKEN = os.environ.get("CF_API_TOKEN", "")
NAMESPACE = os.environ.get("CF_KV_NAMESPACE", "e93f9179e8cc42599ceaab69d4e9cd69")
WORKERS = int(os.environ.get("CF_SEED_WORKERS", "6"))
COMBOS = [("1m", "1d"), ("5m", "5d"), ("15m", "5d"), ("1h", "1mo"), ("1d", "6mo")]
TTL = 604800


def get_json(url):
    with urllib.request.urlopen(urllib.request.Request(url), timeout=60) as response:
        return json.loads(response.read().decode("utf-8"))


def seed_one(symbol, interval, rng, base, headers):
    query = urllib.parse.urlencode({"symbol": symbol, "interval": interval, "range": rng})
    payload = get_json(f"{LOCAL}/api/history?{query}")
    candles = payload.get("candles") or []
    if not candles:
        return f"{symbol} {interval}/{rng}: no candles"
    key = urllib.parse.quote(f"candles:{symbol}:{interval}:{rng}", safe="")
    request = urllib.request.Request(
        f"{base}/{key}?expiration_ttl={TTL}",
        data=json.dumps(candles, separators=(",", ":")).encode("utf-8"),
        method="PUT",
        headers={**headers, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200:
            return f"{symbol} {interval}/{rng}: KV {response.status}"
    return f"{symbol} {interval}/{rng}: {len(candles)} bars"


def main() -> int:
    if not (ACCOUNT and TOKEN):
        print("CF_ACCOUNT_ID and CF_API_TOKEN are required", file=sys.stderr)
        return 2

    config_text = (Path(__file__).resolve().parent.parent / "cloudflare" / "config.js").read_text(
        encoding="utf-8"
    )
    synthetic = sorted(json.loads(config_text.split("export default ", 1)[1].rstrip(";\n"))["deriv"])
    base = (
        f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}"
        f"/storage/kv/namespaces/{NAMESPACE}/values"
    )
    headers = {"Authorization": f"Bearer {TOKEN}"}
    print(f"seeding {len(synthetic)} synthetic symbols with {WORKERS} workers")

    written = 0
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = [
            pool.submit(seed_one, symbol, interval, rng, base, headers)
            for symbol in synthetic
            for interval, rng in COMBOS
        ]
        for future in as_completed(futures):
            try:
                line = future.result()
            except Exception as error:  # noqa: BLE001 - keep seeding the rest
                print(f"  failed: {error}")
                continue
            if " bars" in line:
                written += 1
            print(f"  {line}")
    print(f"stored {written} candle sets in KV")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
