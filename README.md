# PyView

TradingView-style charting app with a Rust edge server, a Python market-data
service, and a TypeScript-rendered canvas chart.

## Cloudflare deployment

A Worker implementation of the same `/api` contract lives in `cloudflare/`, so
the app also runs entirely on Cloudflare's edge:

- **Live deployment:** <https://pyview.toxicmuchacho.workers.dev>
- `cloudflare/worker.js` serves `public/` (built by `npm run build:cloudflare`)
  and answers `/api/meta`, `/api/history`, `/api/live`, `/api/stream`,
  `/api/quotes`, `/api/overview`, `/api/search`, `/api/factory` and
  `/api/workspace`.
- Market data comes straight from Yahoo Finance (history/quote search) and
  Biquote's keyless MT5 API (spot ticks and bars). Deriv synthetic indices would
  normally need a persistent WebSocket, so it relies on HTTP feeds only.
- Nairobi Securities Exchange quotes and daily history come from AFX
  (`afx.kwayisi.org`), which publishes the NSE board and one close-only series
  per counter; the Worker parses both and flags the data as end-of-day.
- Workspaces persist in Workers KV (`WORKSPACE` binding); the KV namespace id is
  in `wrangler.jsonc`. The browser also mirrors the active settings in a cookie,
  so a reload restores the symbol, timeframe and chart style even when KV is
  unreachable.
- `scripts/export-config.py` regenerates `cloudflare/config.js` from the Python
  tables, so symbol lists stay in step with `app.py`.

Deploy by hand:

```bash
export CLOUDFLARE_API_TOKEN=...      # Workers Scripts: Edit, KV, Durable Objects
export CLOUDFLARE_ACCOUNT_ID=...
npm ci
npm run deploy                      # build + build:cloudflare + wrangler deploy
```

`.github/workflows/ci.yml` builds both backends on every push and PR, and
`.github/workflows/deploy-cloudflare.yml` publishes the Worker on `main` and then
smoke-tests the public endpoints. Add `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` as repository secrets for that workflow.

## Run

```bash
./run.sh
```

Then open <http://localhost:5000>.

The script:

1. builds the minified TypeScript bundle with esbuild (when `node_modules` exists),
2. starts the Python/yfinance data service on `:5001` unless one is already running,
3. builds the Rust edge server when its sources changed, then runs it on `:5000`,
4. forwards `:5000` through ngrok to the public link in `instaructions.txt`
   and prints the `Public:` URL.

Public forwarding resolves the short link once and caches the ngrok host in
`.ngrok-domain`, so a shorturl outage does not disable the tunnel. Set
`NGROK_DOMAIN=your-name.ngrok-free.dev` to override the target,
`NGROK_BIN=/path/to/ngrok` to pick a specific agent, or `NGROK_DISABLE=1` to
skip the tunnel. The agent needs an authtoken in `~/.config/ngrok/ngrok.yml`
(or `NGROK_AUTHTOKEN`). If `:5000` is already serving PyView the script stops
instead of starting a second copy.

`python app.py` still works for data-service-only development (on `:5000`
by default), but the normal entry point is the Rust server.

The data service binds `127.0.0.1` unless `PYVIEW_HOST` says otherwise, so the
unauthenticated API is not on the LAN by accident; only the Rust edge listens
publicly. Both servers send `Content-Security-Policy`, `X-Frame-Options: DENY`,
`nosniff`, a referrer policy and a permissions policy, and the edge strips
client-supplied credentials and forwarding headers before proxying.

### Docker

No toolchain needed: the image builds the Rust server and installs the Python
data service, then runs both under one entrypoint.

```bash
docker compose up --build      # or: docker build -t pyview . && docker run -p 5000:5000 pyview
```

Then open <http://localhost:5000>. `workspace.json` and `data/` (which holds
the SQLite workspace, `data/pyview.db`) are mounted from the project directory
by `docker-compose.yml`, so the saved workspace and caches survive a restart. The image is self-contained and works on any host
with Docker (Linux, macOS, Windows/WSL).

### Saved workspace

The chart layout, indicators, drawings, watchlist order and the right-panel
width live in `data/pyview.db` (SQLite). The first start imports the existing
`workspace.json`; saves update both the database and that file, so settings
survive stopping and restarting the app. The API shape is unchanged:
`GET /api/workspace` returns the newest snapshot and `PUT /api/workspace`
stores one (512 KB limit). The browser also keeps a copy and, whichever copy
has the newer `savedAt`, wins on load, so a save made while the backend was
down is not lost.

## Architecture

| Layer | File | Responsibility |
| --- | --- | --- |
| Rust edge | `server/src/main.rs` | serves `/static` and the app shell, reverse-proxies `/api/*`, brotli/gzip, cache headers, health |
| Python data | `app.py` | Biquote spot tape, yfinance history/search/quotes, ForexFactory news, Natural Earth globe dots, workspace persistence |
| TypeScript UI | `src/*.ts` | chart renderer, indicator runtime, watchlist, Factory panel |
| Bundle output | `static/js/app.js` | generated by `npm run build` |

## Live data

Spot prices come from **Biquote's keyless MT5 feed** (`XAUUSD`, `XAGUSD`, the
major FX pairs and `BTCUSD`/`ETHUSD` for Bitcoin and Ethereum, which keep
quoting through the weekend). A background Python tape polls the latest ticks,
and the browser receives them over **SSE at `/api/stream`**; the Rust edge
proxies the stream without buffering it. The quote panel, last-price line and
newest candle all update from the same tick.

The searchable instrument list spans 51 FX pairs (majors, crosses and exotics
including `USDKES`), gold/silver plus WTI, Brent, gasoline, heating oil, natural
gas, copper, platinum and palladium, the grain and soft complexes (corn, wheat,
soybeans, coffee, sugar, cocoa, cotton, orange juice), livestock, 40 US stocks,
ETFs, 20 crypto pairs, the main cash indices (S&P 500, Nasdaq, Dow, DAX, FTSE,
Nikkei, ASX, Hang Seng, CAC, Stoxx, Nifty, Sensex, KOSPI, Bovespa, IPC, JKSE,
VIX) and the E-mini futures.

The symbol picker never depends on the network: `src/instruments.ts` ships the
same catalog in the bundle, so the popular list, search (including aliases such
as `btcusd` or `gold`) and the interval toolbar still work while `/api/meta` is
slow or the data service is restarting. Server search results are merged in
when they arrive, and the app retries `/api/meta` in the background.

All 70 counters on the **Nairobi Securities Exchange** are available with the
`.NR` suffix (for example `SCOM.NR`, `EQTY.NR`, `KCB.NR`). The Worker reads the
AFX board for quotes and AFX's daily close series for history, so Nairobi charts
are end-of-day and flagged `delayed`. Nothing in the app depends on Deriv's
synthetic indices.

`XAUUSD247` is a separate 24/7 gold symbol. ThinkMarkets does not expose a
public quote API for it, so it is priced from a keyless continuous XAU/USD spot
feed whose tick is spliced onto Yahoo's gold history — it keeps moving while
the weekday `XAUUSD` market is shut.

Intraday spot charts (1m–1h) are built **only from that same spot feed** — no
Yahoo series, no basis shift, and the current bar finishes on the live tick, so
the candles and the stream are one continuous series. The feed keeps a short
window per timeframe (about 5 h of 1m, 1 d of 5m, 2 d of 15m, 4 d of 30m, 7 d of
1h), so a longer range simply shows everything it holds; a feed outage falls
back to the old Yahoo-spliced series instead of a blank chart.

Daily and weekly spot candles still come from Yahoo, shifted onto the live spot
basis and finished on the current price, which keeps the 1Y/5Y/max history
without the old COMEX futures basis.

`/api/live` also keeps its fast quote/bar fallback warm, and the watchlist uses
a batched spot quote request every five seconds. The browser never calls a
market-data provider directly.

`XAUUSD` spot has a daily 22:00–23:00 UTC maintenance break. During it the feed
is marked `market closed` and the last real spot price is retained; ticks resume
when the market reopens. `XAUUSD247` is unaffected.

### Chart interaction

- Drag the chart body to pan **both time and price**, including into the blank
  space after the newest candle.
- The price axis labels a level every ~26 px, so the grid carries the levels
  between the round hundreds instead of only the numbers ending in zero.
- Scroll over the chart to zoom time around the pointer.
- Drag the right price axis to stretch or compress **only** the price scale
  (drag up to zoom in); the price you grab stays under the pointer and the chart
  never slides sideways from the axis. Drag the bottom time axis the same way to
  stretch or compress time without touching prices.
- Double-click the chart to reset the view, or the price axis to reset the price
  scale.
- **Chart shift** (Settings → Chart shift) keeps 0–60 empty bar slots to the
  right of the price, so the newest candle is not glued to the axis. It defaults
  to 10 bars, is saved with the workspace, and is preserved while panning,
  zooming and streaming new bars.
- **Phone:** one finger pans and flings (the chart glides to a stop like the
  TradingView chart); two fingers pinch, and sliding both fingers moves the
  chart at the same time, with the bar and price under your fingers staying put.
  Lifting one finger of a pinch continues the pan without a jump. The page
  itself never zooms — the viewport locks scale, the canvas owns `touch-action`
  and the page cannot scroll or bounce — so the chart is the only thing that
  responds to a gesture. The right panel is a full-screen drawer on a phone and
  starts closed, so the chart gets the whole screen.
- **Indicator settings:** tap or click an indicator name in the chart legend to
  open its settings dialog with every `input.*` the script declares; changes
  redraw immediately and are saved with the workspace. The same dialog hides or
  removes the study, so a study can be edited and deleted straight from the
  chart legend. The legend row is underlined on hover, as in TradingView.

### Drawing tools

Beyond trend line, horizontal line, rectangle, Fibonacci and measure:

- **Long / Short position** — pick the tool, then click the entry and the trade
  appears with a default stop and a 2R target (drag instead of clicking to set
  the stop yourself). Profit and loss zones use the candle green/red, the price
  scale carries entry/target/stop markers, and the caption shows quantity,
  risk/reward and the live PnL coloured by profit or loss. Tap or click the box
  to open its settings — account size, risk %, lot size, leverage, entry, profit
  and stop levels, qty precision. The trade is a finite box on the time axis
  (entry bar plus a 24-bar projection), not a band glued to the right edge:
  drag the body to slide it through time and price, drag the left grip to move
  the entry bar, drag the right grip to change how far the trade projects, and
  drag the target/stop/entry lines to resize the levels. Levels, span and
  settings are saved with the workspace.
- **Position results** — the tool scans the candles inside the trade and marks
  the bar that reached the target or the stop: the coloured zones stop there,
  the remainder is dimmed, a vertical line plus a `TP`/`SL` badge appears at the
  filled level, and the caption shows the realised result instead of a live
  PnL. If one candle touches both levels the stop is assumed to have filled
  first, because the intra-bar order is unknowable. When the whole trade fits
  inside one bar of a coarser interval (1D/1W), that bar is judged instead of
  reporting no result.
- **Positions survive every timeframe** — a position is painted from its stored
  timestamps on every frame, never from a cached bar number: new candles, more
  history and interval switches cannot push it onto a different candle. The bar
  index is just a cache next to the timestamp. A trade shorter than one bar of
  the current interval still gets a visible, draggable box. Positions are saved
  once per symbol and shown on every interval; other drawings stay scoped to
  the interval they were drawn on. Workspaces written by older builds save a
  position under the interval it was drawn on: it is stamped with that
  interval's candle time on load and consolidated into the symbol-wide bucket,
  so its old copies cannot show up twice or jump on other timeframes.
- **Fixed Range Volume Profile** — drag a time range; volume is binned over the
  prices that range traded (each bar's volume spread across its high-low), with
  a point-of-control line and the value area (VAH/VAL, 70% by default). Select
  the profile to edit its row count, value-area percentage and level labels in
  its settings dialog, drag either edge to profile a different range, or drag
  the body to move it.

All prices on the axis, badges, legend and tools use five decimal places.

### Rendering

Both canvases repaint only what changed: crosshair movement touches the overlay
layer, while data changes repaint the base layer inside one animation frame.
Gridlines, volume columns and colour conversions are batched/memoised per frame
instead of issuing one draw call (or one hex parse) per element. A full base
frame of a 190-bar chart measures ~0.2 ms median (0.7 ms p95) in headless Chrome
with two studies loaded.

Candles are snapped to whole pixels: each bar has one integer column, the body
uses an odd width so it always has a true centre pixel, and the wick is stroked
on that same column — the body and wick can no longer drift a pixel apart on
fractional positions. Below 1.5 px per bar the body is dropped and the bar is
drawn as a single high-low column, which is what keeps a zoomed-out chart
symmetric instead of looking like every candle has lost its lower wick.

## Indicators

Built-in overlay/separate indicators live in `src/indicators.ts`.

- **Trading Sessions** — Tokyo/London/New York boxes, open/close lines,
  average price, range and labels. Uses IANA time zones through `Intl`, so DST
  changes are automatic.
- **Liquidity Pools [LuxAlgo]** — bar-by-bar port of the Pine liquidity-pool
  logic: zone contacts, confirmation bars, merging, mitigation, volume
  accumulation, extensions and labels.
- **Liquidity Voids [LuxAlgo]** — pockets where consecutive bodies never
  overlap, extended until price trades back through them.
- **Premium / Discount Zones [LuxAlgo]** — range high/low split at the
  equilibrium, with the 0.62–0.79 OTE band shaded inside the discount.
- **ICT Killzones [LuxAlgo]** — Asia, London, New York AM/PM boxes plus the
  10–11 and 14–15 UTC Silver Bullet windows, built from candle timestamps in
  UTC so DST does not shift them.
- **Squeeze Momentum [LuxAlgo]** — Bollinger/Keltner squeeze with linear
  regression momentum and release markers.
- **WaveTrend Oscillator [LuxAlgo]** — channel/average smoothed HLC3 with
  buy/sell markers only on oversold/overbought crosses.
- **Divergences (RSI) [LuxAlgo]** — regular (and optionally hidden) pivot-based
  divergence lines between price swings and RSI.
- Custom scripts use the same runtime with `candles`, `ta`, `input`, `plot`,
  `box`, `seg`, `label`, `marker` and `ctx`.

Shape-only studies (Liquidity Pools, Order Blocks, Market Structure, Support &
Resistance, Trendlines, Equal Highs & Lows, Voids, Premium/Discount, Killzones,
Divergences) stay loaded when a timeframe simply has no setups: they draw
nothing instead of failing with "produced no output", so switching interval no
longer makes a study disappear from the legend. Zones are recomputed from each
timeframe's bars, as in TradingView; a live liquidity pool now extends to the
current bar on every interval instead of stopping at its last contact bar.
Trading Sessions and ICT Killzones are intraday windows: on 1D and higher they
remain in the list without drawing, because a daily bar cannot show an hour
window (previously Killzones painted an incorrect Asia-only box there).

### Calendar (Factory) panel

The calendar never blocks a page load. `/api/factory` answers from the last
successful snapshot on disk and refreshes the ForexFactory feed in a background
thread (`_news_snapshot` / `_refresh_factory_news_async`); the browser re-polls
when the payload is older than a minute. Cold open measured 4 ms instead of the
~9.4 s a synchronous scrape used to take.

## Checks used during development

- `window.__pyview.listBuiltins()` / `window.__pyview.runBuiltin(id)` — runs any
  built-in indicator against the loaded candles in headless Chrome and reports
  plots/boxes/lines/labels/markers, so indicator changes are verified without
  clicking through the UI. All 32 built-ins pass (15 LuxAlgo-labelled).

- Indicator output across 1m/5m/15m/1h/1D/1W/1M (headless `runIndicator`):
  every built-in returns `ok` on every timeframe, and live liquidity zones
  reach the newest bar.

- `python3 -m py_compile app.py`
- `npm run build`
- `cargo build --release --manifest-path server/Cargo.toml`
- `curl -N http://127.0.0.1:5000/api/stream?symbol=XAUUSD` (ticks plus
  keep-alives stayed connected past the old 20-second proxy timeout)
- Headless Chrome checks for spot quote/last-candle alignment, the live
  Biquote feed label, and chart drag panning both axes
- Headless Chrome checks for XAUUSD/EURUSD search and loading, live quote,
  session DST shift (New York 13:30 → 14:30 UTC after Nov 1), price-axis
  zoom without translation, Factory globe/news, and liquidity shapes.
- Headless Chrome frame benchmark and chart-shift checks: 190 visible bars at
  1336×831 and at 2× DPR repaint in ~0.5–0.6 ms median (p95 < 3 ms); the gap
  after the newest candle equals the configured shift (10 bars ≈ 5.4 % of the
  plot) after load, symbol switch, wheel zoom, drag past the last bar, reset
  and streamed ticks, and `chartShift` round-trips through `/api/workspace`.
