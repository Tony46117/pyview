"""Regenerate cloudflare/config.js from the Python data service.

The Worker keeps its own copy of the instrument meta, interval table, symbol
aliases and spot map so it can answer /api/meta without importing Flask. Run
this after changing those tables in app.py or deriv_feed.py:

    .venv/bin/python scripts/export-config.py && npm run deploy
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app

config = {
    "instruments": [
        {
            "symbol": symbol,
            "name": name,
            "exchange": exchange,
            "type": kind,
            "category": app.INSTRUMENT_CATEGORIES.get(symbol, ""),
        }
        for symbol, name, exchange, kind in app.STATIC_INSTRUMENTS
    ],
    "aliases": app.SYMBOL_ALIASES,
    "popular": app.POPULAR_SYMBOLS,
    "spot": app.SPOT_SYMBOLS,
    "intervals": {
        key: {"label": spec["label"], "yf": spec["yf"], "ranges": spec["ranges"]}
        for key, spec in app.INTERVALS.items()
    },
    "ranges": app.RANGE_LABELS,
    "centres": app.CCY_CENTRES,
    "defaultSymbol": app.DEFAULT_SYMBOL,
}

target = Path(__file__).resolve().parent.parent / "cloudflare" / "config.js"
target.write_text(
    "// Generated from app.py by scripts/export-config.py; keep in sync with the Python service.\n"
    "export default " + json.dumps(config, separators=(",", ":")) + ";\n",
    encoding="utf-8",
)
print(f"wrote {target}")
