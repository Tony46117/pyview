/**
 * PyView on Cloudflare Workers.
 *
 * The Flask service in app.py cannot run on Workers (yfinance/pandas and the
 * shared background tick tapes need a real process), so this Worker implements
 * the same /api contract directly on top of the upstream HTTP/WebSocket feeds:
 * Yahoo Finance for history and non-spot quotes, Biquote's keyless MT5 API for
 * true spot ticks, and AFX's public Nairobi board for NSE Kenya equities.
 * Workspaces are stored in Workers KV.
 */

import CONFIG from './config.js';

const YAHOO_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  Accept: 'application/json,text/plain,*/*',
};
const SYMBOL_RE = /^[A-Za-z0-9.^=_\-]{1,24}$/;
const FEED_NSE = 'AFX · Nairobi Securities Exchange';
const FEED_SPOT = 'Biquote · MT5 spot';
const BIQUOTE_API = 'https://biquote.io';
const BIQUOTE_LIMITS = { '1m': 300, '5m': 288, '15m': 192, '30m': 192, '1h': 168 };
// Yahoo has no 3m/45m/2h/4h/6h interval, so those are folded from the nearest
// base series. Seconds are built from live ticks in the browser instead.
const INTERVAL_MS = { '1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000, '60m': 3600000 };
const RESAMPLE = { '3m': 3, '45m': 3, '2h': 2, '4h': 4, '6h': 6 };
const LIVE_INTERVAL = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1h' };

/* ------------------------------------------------------------------ helpers */

const round = (value, digits = 6) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const scale = 10 ** digits;
  return Math.round(number * scale) / scale;
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fold base candles into larger buckets, keeping open/high/low/close/volume. */
function resampleCandles(candles, bucketMs) {
  const out = [];
  for (const bar of candles) {
    const bucket = Math.floor(bar[0] / bucketMs) * bucketMs;
    const last = out[out.length - 1];
    if (!last || last[0] !== bucket) {
      out.push([bucket, bar[1], bar[2], bar[3], bar[4], bar[5] || 0]);
      continue;
    }
    last[2] = Math.max(last[2], bar[2]);
    last[3] = Math.min(last[3], bar[3]);
    last[4] = bar[4];
    last[5] += bar[5] || 0;
  }
  return out;
}

/** Cache API helper: several clients share one upstream fetch per TTL. */
async function cachedJSON(key, ttlSeconds, loader) {
  const cache = caches.default;
  const request = new Request(`https://pyview.internal/cache/${encodeURIComponent(key)}`);
  const hit = await cache.match(request);
  if (hit) {
    try {
      return await hit.json();
    } catch {
      /* fall through to a fresh load */
    }
  }
  const value = await loader();
  if (value !== undefined) {
    const response = new Response(JSON.stringify(value), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${ttlSeconds}` },
    });
    try {
      await cache.put(request, response);
    } catch {
      /* cache misses are never fatal */
    }
  }
  return value;
}

const canonical = (symbol) => CONFIG.aliases[symbol.toUpperCase()] || symbol.toUpperCase();
const isNse = (symbol) => /\.NR$/.test(symbol.toUpperCase());
const isSpot = (symbol) => Boolean(CONFIG.spot[symbol.toUpperCase()]);
const metaFor = (symbol) =>
  CONFIG.instruments.find((item) => item.symbol === symbol.toUpperCase()) || {};

/* ------------------------------------------------------------------- Yahoo */

async function yahooChart(symbol, intervalKey, range) {
  const spec = CONFIG.intervals[intervalKey];
  const encoded = encodeURIComponent(canonical(symbol));
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  let lastError = null;
  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encoded}?interval=${spec.yf}&range=${range}&includePrePost=false&events=div%2Csplit`;
      const response = await fetch(url, { headers: YAHOO_HEADERS });
      if (!response.ok) throw new Error(`Yahoo returned ${response.status}`);
      const payload = await response.json();
      const result = payload?.chart?.result?.[0];
      if (!result) throw new Error(payload?.chart?.error?.description || 'No Yahoo data');
      const stamps = result.timestamp || [];
      const quote = result.indicators?.quote?.[0] || {};
      const candles = [];
      for (let index = 0; index < stamps.length; index += 1) {
        const open = quote.open?.[index];
        const high = quote.high?.[index];
        const low = quote.low?.[index];
        const close = quote.close?.[index];
        if ([open, high, low, close].some((value) => value === null || value === undefined || !Number.isFinite(Number(value)))) {
          continue;
        }
        const volume = Number(quote.volume?.[index]);
        candles.push([
          Number(stamps[index]) * 1000,
          round(open),
          round(high),
          round(low),
          round(close),
          Number.isFinite(volume) ? Math.round(volume) : 0,
        ]);
      }
      if (!candles.length) throw new Error('No usable candles');
      return {
        candles,
        timezone: result.meta?.exchangeTimezoneName || 'UTC',
        previousClose: result.meta?.chartPreviousClose ?? result.meta?.previousClose ?? null,
      };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Yahoo unavailable');
}

async function yahooSpark(symbols) {
  if (!symbols.length) return {};
  const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(
    symbols.join(','),
  )}&range=1d&interval=5m&includePrePost=false`;
  const response = await fetch(url, { headers: YAHOO_HEADERS });
  if (!response.ok) throw new Error(`Yahoo spark returned ${response.status}`);
  const payload = await response.json();
  const out = {};
  for (const canonicalSymbol of symbols) {
    const item = payload?.[canonicalSymbol];
    if (!item) continue;
    const closes = (item.close || []).filter((value) => Number.isFinite(Number(value)));
    const price = round(item.fulldayPrice ?? closes[closes.length - 1]);
    const previous = round(item.previousClose ?? item.chartPreviousClose);
    if (price === null) continue;
    const stamps = item.timestamp || [];
    out[canonicalSymbol] = {
      price,
      previousClose: previous,
      change: previous ? round(price - previous) : 0,
      changePct: previous ? round(((price - previous) / previous) * 100, 3) : 0,
      volume: 0,
      time: stamps.length ? Number(stamps[stamps.length - 1]) * 1000 : null,
      live: true,
    };
  }
  return out;
}

async function yahooSearch(query) {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    query,
  )}&quotesCount=12&newsCount=0&enableFuzzyQuery=true`;
  const response = await fetch(url, { headers: YAHOO_HEADERS });
  if (!response.ok) return [];
  const payload = await response.json();
  return Array.isArray(payload?.quotes) ? payload.quotes : [];
}

/* --------------------------------------------------------------- NSE Kenya */

const NSE_BASE = 'https://afx.kwayisi.org';
const nseTicker = (symbol) => symbol.toUpperCase().replace(/\.NR$/, '');
const nseDateMs = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

async function nseHTML(path) {
  // AFX is a slow origin (the per-counter chart script takes ~10 s cold), so
  // give it room; responses are cached for 15 minutes after the first hit.
  const response = await fetch(`${NSE_BASE}${path}`, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`Nairobi feed returned ${response.status}`);
  return response.text();
}

/** One board fetch serves every Nairobi quote; KV keeps it fast and fresh. */
async function nseBoard(env) {
  if (env?.WORKSPACE) {
    const stored = await env.WORKSPACE.get('nse:board', 'json').catch(() => null);
    if (stored?.quotes && Object.keys(stored.quotes).length) return stored.quotes;
  }
  return cachedJSON('nse:board', 60, async () => {
    const html = await nseHTML('/nse/');
    const quotes = {};
    const pattern =
      /<a href=https:\/\/afx\.kwayisi\.org\/nse\/([a-z0-9]+)\.html title="([^"]+)">([A-Z0-9]+)<\/a><td><a [^>]*>[^<]+<\/a><td>([\d,]*)<td>([\d.,]*)<td(?: class=(?:hi|lo))?>([+-]?[\d.,]*)</g;
    for (const match of html.matchAll(pattern)) {
      const [, slug, rawName, ticker, volume, rawPrice, rawChange] = match;
      const price = round(rawPrice.replace(/,/g, ''));
      if (price === null) continue;
      const change = round(rawChange.replace(/,/g, ''));
      const previousClose = change === null ? null : round(price - change);
      quotes[ticker] = {
        slug,
        name: rawName.replace(/&amp;/g, '&'),
        price,
        change,
        previousClose,
        changePct: previousClose ? round((change / previousClose) * 100, 3) : null,
        volume: Number(String(volume).replace(/,/g, '')) || 0,
      };
    }
    if (!Object.keys(quotes).length) throw new Error('Nairobi board was empty');
    if (env?.WORKSPACE) {
      await env.WORKSPACE.put('nse:board', JSON.stringify({ savedAt: Date.now(), quotes }), {
        expirationTtl: 86400,
      }).catch(() => {});
    }
    return quotes;
  });
}

/** AFX ships the full daily close series as a tiny Highcharts script. */
async function nseCloses(env, symbol) {
  const ticker = nseTicker(symbol);
  const stored = env?.WORKSPACE ? await env.WORKSPACE.get(`nse:closes:${ticker}`, 'json').catch(() => null) : null;
  if (Array.isArray(stored) && stored.length) return stored;
  const rows = await cachedJSON(`nse:closes:${ticker}`, 900, async () => {
    const script = await nseHTML(`/chart/nse/${ticker.toLowerCase()}`);
    const out = [];
    const pattern = /\[d\("(\d{4}-\d{2}-\d{2})"\),([\d.]+)\]/g;
    for (const match of script.matchAll(pattern)) out.push([nseDateMs(match[1]), Number(match[2])]);
    return out;
  });
  if (!rows.length) throw new Error(`No Nairobi prices for ${symbol}.`);
  if (env?.WORKSPACE) {
    await env.WORKSPACE.put(`nse:closes:${ticker}`, JSON.stringify(rows), { expirationTtl: 604800 }).catch(() => {});
  }
  return rows;
}

const NSE_RANGE_DAYS = { '1d': 1, '5d': 7, '1mo': 31, '3mo': 92, '6mo': 183, '1y': 365, '2y': 730, '5y': 1826, max: 0 };

/** Nairobi is an end-of-day market: intraday intervals reuse the daily bars. */
function nseCandles(rows, intervalKey, range) {
  let series = rows.map(([stamp, close], index) => {
    const previous = index ? rows[index - 1][1] : close;
    return [stamp, previous, Math.max(previous, close), Math.min(previous, close), close, 0];
  });
  if (intervalKey === '1wk' || intervalKey === '1mo') {
    const buckets = new Map();
    for (const bar of series) {
      const date = new Date(bar[0]);
      const key =
        intervalKey === '1mo'
          ? `${date.getUTCFullYear()}-${date.getUTCMonth()}`
          : `${date.getUTCFullYear()}-${Math.floor((bar[0] - Date.UTC(date.getUTCFullYear(), 0, 1)) / 604800000)}`;
      const bucket = buckets.get(key);
      if (!bucket) {
        buckets.set(key, [bar[0], bar[1], bar[2], bar[3], bar[4], 0]);
        continue;
      }
      bucket[2] = Math.max(bucket[2], bar[2]);
      bucket[3] = Math.min(bucket[3], bar[3]);
      bucket[4] = bar[4];
    }
    series = [...buckets.values()];
  }
  const cutoff =
    range === 'max'
      ? 0
      : range === 'ytd'
        ? Date.UTC(new Date().getUTCFullYear(), 0, 1)
        : Date.now() - (NSE_RANGE_DAYS[range] ?? 183) * 86400000;
  return series.filter((bar) => bar[0] >= cutoff);
}

/* ------------------------------------------------------------------ Biquote */

function isoMs(value) {
  if (!value) return null;
  const stamp = Date.parse(String(value));
  return Number.isFinite(stamp) ? stamp : null;
}

function normaliseBiquote(symbol, item) {
  if (!item || typeof item !== 'object') return null;
  const bid = Number(item.bid);
  const ask = Number(item.ask);
  const price = Number(item.mid);
  if (!(price > 0 && bid > 0 && ask > 0)) return null;
  const pct = Number(item.dayDiffPercent);
  const previous = Number.isFinite(pct) && pct > -100 ? price / (1 + pct / 100) : null;
  const stamp = isoMs(item.timestamp || item.lastQuoteAt);
  let ageSeconds = item.quoteAgeSeconds;
  if (ageSeconds === undefined && stamp !== null) ageSeconds = Math.max(0, Math.floor(Date.now() / 1000 - stamp / 1000));
  const ageMs = ageSeconds === undefined || ageSeconds === null ? null : Math.round(Number(ageSeconds) * 1000);
  const marketState = String(item.marketState || '').toLowerCase() || null;
  const stale = Boolean(item.stale) || marketState === 'closed' || (ageMs || 0) > 90000;
  return {
    symbol,
    price: round(price),
    bid: round(bid),
    ask: round(ask),
    spread: round(ask - bid),
    previousClose: round(previous),
    change: previous ? round(price - previous) : null,
    changePct: Number.isFinite(pct) ? round(pct, 4) : null,
    timestamp: stamp,
    receivedAt: Date.now(),
    ageMs,
    marketState,
    stale,
    source: item.source || 'MetaTrader 5',
    feed: FEED_SPOT,
  };
}

async function biquoteTicks(symbols) {
  const wanted = [...new Set(symbols.map((symbol) => symbol.toUpperCase()))].filter(isSpot);
  if (!wanted.length) return {};
  const params = new URLSearchParams();
  for (const symbol of wanted) params.append('symbols', CONFIG.spot[symbol]);
  const response = await fetch(`${BIQUOTE_API}/api/latest?${params}`, {
    headers: YAHOO_HEADERS,
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) return {};
  const payload = await response.json();
  const out = {};
  for (const symbol of wanted) {
    const tick = normaliseBiquote(symbol, payload?.[CONFIG.spot[symbol]]);
    if (tick) out[symbol] = tick;
  }
  return out;
}

async function biquoteBars(symbol, intervalKey, limit) {
  const code = CONFIG.spot[symbol.toUpperCase()];
  if (!code || !BIQUOTE_LIMITS[intervalKey]) return [];
  const response = await fetch(
    `${BIQUOTE_API}/api/${code}/ohlc?interval=${intervalKey}&limit=${Math.max(1, Math.min(1000, limit))}`,
    { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(7000) },
  );
  if (!response.ok) return [];
  const payload = await response.json();
  const bars = [];
  for (const item of [...(payload?.bars || [])].reverse()) {
    const stamp = isoMs(item.openTime);
    if (stamp === null) continue;
    const open = round(item.open);
    const high = round(item.high);
    const low = round(item.low);
    const close = round(item.close);
    if ([open, high, low, close].some((value) => value === null)) continue;
    bars.push([stamp, open, high, low, close, Math.round(Number(item.tickVolume || item.volume || 0))]);
  }
  return bars;
}

/* -------------------------------------------------------------- spot helpers */

const spotMeta = (tick) => ({
  symbol: tick.symbol,
  bid: tick.bid,
  ask: tick.ask,
  spread: tick.spread,
  feed: tick.feed,
  source: tick.source,
  ageMs: tick.ageMs,
  marketState: tick.marketState,
  stale: tick.stale,
});

/** Shift Yahoo candles onto the live spot basis, and finish the last bar. */
function alignCandles(candles, tick) {
  if (!candles.length || !tick) return { candles, basis: 0 };
  const anchor = candles[candles.length - 1][4];
  const basis = tick.price - anchor;
  const shifted = candles.map((row) => [
    row[0],
    round(row[1] + basis),
    round(row[2] + basis),
    round(row[3] + basis),
    round(row[4] + basis),
    row[5],
  ]);
  return { candles: shifted, basis: round(basis) };
}

/* ----------------------------------------------------------------- handlers */

async function apiMeta() {
  return json({
    port: 5000,
    defaultSymbol: CONFIG.defaultSymbol,
    defaultInterval: '1d',
    defaultRange: '6mo',
    intervals: Object.entries(CONFIG.intervals).map(([id, spec]) => ({
      id,
      label: spec.label,
      ranges: spec.ranges.map((range) => ({ id: range, label: CONFIG.ranges[range] })),
    })),
    popular: CONFIG.instruments.filter((item) => CONFIG.popular.includes(item.symbol)),
    categories: [...new Set(CONFIG.instruments.map((item) => item.category).filter(Boolean))],
    instruments: CONFIG.instruments,
    runtime: 'cloudflare-workers',
  });
}

async function apiHistory(url, env) {
  const symbol = (url.searchParams.get('symbol') || '').trim().toUpperCase();
  const intervalKey = (url.searchParams.get('interval') || '1d').trim();
  const range = (url.searchParams.get('range') || '6mo').trim();
  if (!SYMBOL_RE.test(symbol)) return json({ error: 'Invalid or missing symbol.' }, 400);
  const spec = CONFIG.intervals[intervalKey];
  if (!spec) return json({ error: `Unsupported interval: ${intervalKey}` }, 400);
  if (!spec.ranges.includes(range)) return json({ error: `Range ${range} is not available for ${intervalKey} bars.` }, 400);

  if (intervalKey === '15s' || intervalKey === '30s') {
    return json({ error: 'Second bars are built from the live tape; turn Live on to chart them.' }, 400);
  }

  const started = Date.now();
  try {
    if (isNse(symbol)) {
      const rows = await nseCloses(env, symbol);
      const candles = nseCandles(rows, intervalKey, range);
      if (!candles.length) throw new Error(`No Nairobi prices for ${symbol} in this range.`);
      const quote = (await nseBoard(env).catch(() => ({})))[nseTicker(symbol)];
      if (quote?.price) {
        const live = [...candles[candles.length - 1]];
        live[4] = quote.price;
        live[2] = Math.max(live[2], quote.price);
        live[3] = Math.min(live[3], quote.price);
        candles[candles.length - 1] = live;
      }
      return json({
        symbol,
        resolvedSymbol: nseTicker(symbol),
        interval: intervalKey,
        range,
        timezone: 'Africa/Nairobi',
        fetchMs: Date.now() - started,
        cached: false,
        candles,
        feed: FEED_NSE,
        delayed: true,
        source: 'nse',
      });
    }

    const tick = isSpot(symbol) ? await biquoteTicks([symbol]).then((ticks) => ticks[symbol] || null) : null;

    if (tick && BIQUOTE_LIMITS[intervalKey]) {
      const bars = await biquoteBars(symbol, intervalKey, BIQUOTE_LIMITS[intervalKey]);
      if (bars.length) {
        if (tick.price && !tick.stale) {
          const last = [...bars[bars.length - 1]];
          last[4] = tick.price;
          last[2] = Math.max(last[2], tick.price);
          last[3] = Math.min(last[3], tick.price);
          bars[bars.length - 1] = last;
        }
        return json({
          symbol,
          resolvedSymbol: canonical(symbol),
          interval: intervalKey,
          range,
          timezone: 'UTC',
          fetchMs: Date.now() - started,
          cached: false,
          candles: bars,
          basis: 0,
          feed: tick.feed,
          delayed: Boolean(tick.stale),
          source: 'biquote',
          spot: spotMeta(tick),
        });
      }
    }

    const chart = await cachedJSON(`yahoo-history:${canonical(symbol)}:${intervalKey}:${range}`, 30, () =>
      yahooChart(symbol, intervalKey, range),
    );
    let candles = chart.candles;
    const factor = RESAMPLE[intervalKey];
    if (factor && INTERVAL_MS[spec.yf]) candles = resampleCandles(candles, INTERVAL_MS[spec.yf] * factor);
    let basis = 0;
    if (tick) {
      const aligned = alignCandles(candles, tick);
      candles = aligned.candles;
      basis = aligned.basis;
    }
    return json({
      symbol,
      resolvedSymbol: canonical(symbol),
      interval: intervalKey,
      range,
      timezone: chart.timezone,
      fetchMs: Date.now() - started,
      cached: false,
      candles,
      basis,
      feed: tick ? tick.feed : undefined,
      delayed: tick ? Boolean(tick.stale) : false,
      spot: tick ? spotMeta(tick) : undefined,
    });
  } catch (error) {
    const message = String(error?.message || error);
    return json({ error: /no (data|usable candles)|no candles/i.test(message) ? message : `Could not load data: ${message}` }, 502);
  }
}

async function apiLive(url, env) {
  const symbol = (url.searchParams.get('symbol') || '').trim().toUpperCase();
  const intervalKey = (url.searchParams.get('interval') || '15m').trim();
  if (!SYMBOL_RE.test(symbol)) return json({ error: 'Invalid or missing symbol.' }, 400);
  if (!CONFIG.intervals[intervalKey]) return json({ error: `Unsupported interval: ${intervalKey}` }, 400);

  try {
    if (isNse(symbol)) {
      const [rows, board] = await Promise.all([nseCloses(env, symbol), nseBoard(env).catch(() => ({}))]);
      const quote = board[nseTicker(symbol)] || {};
      const last = rows[rows.length - 1];
      const price = quote.price ?? last[1];
      const previousClose = quote.previousClose ?? (rows.length > 1 ? rows[rows.length - 2][1] : price);
      return json({
        symbol,
        resolvedSymbol: nseTicker(symbol),
        interval: intervalKey,
        liveInterval: intervalKey,
        price,
        previousClose,
        change: quote.change ?? round(price - previousClose),
        changePct: quote.changePct ?? round(previousClose ? ((price - previousClose) / previousClose) * 100 : 0, 3),
        marketTime: last[0],
        bars: [],
        ageMs: Math.max(0, Date.now() - last[0]),
        feed: FEED_NSE,
        delayed: true,
        marketState: 'closed',
        stale: true,
      });
    }

    if (isSpot(symbol)) {
      const tick = (await biquoteTicks([symbol]))[symbol];
      if (!tick) return json({ error: 'Live tape unavailable for this symbol.' }, 503);
      let bars = [];
      if (BIQUOTE_LIMITS[intervalKey]) {
        const raw = await biquoteBars(symbol, intervalKey, 24);
        if (raw.length && !tick.stale) {
          const last = [...raw[raw.length - 1]];
          last[4] = tick.price;
          last[2] = Math.max(last[2], tick.price);
          last[3] = Math.min(last[3], tick.price);
          bars = [...raw.slice(0, -1), last];
        } else {
          bars = raw;
        }
      }
      return json({
        symbol,
        resolvedSymbol: canonical(symbol),
        spotSymbol: symbol,
        interval: intervalKey,
        liveInterval: LIVE_INTERVAL[intervalKey] || intervalKey,
        price: tick.price,
        previousClose: tick.previousClose,
        change: tick.change,
        changePct: tick.changePct,
        marketTime: tick.timestamp,
        bars,
        ageMs: tick.ageMs,
        feed: tick.feed,
        delayed: Boolean(tick.stale),
        marketState: tick.marketState,
        stale: Boolean(tick.stale),
        spot: spotMeta(tick),
      });
    }

    const quote = (await yahooSpark([canonical(symbol)]))[canonical(symbol)];
    if (!quote) return json({ error: 'Live tape unavailable for this symbol.' }, 503);
    return json({
      symbol,
      resolvedSymbol: canonical(symbol),
      interval: intervalKey,
      liveInterval: LIVE_INTERVAL[intervalKey] || intervalKey,
      price: quote.price,
      previousClose: quote.previousClose,
      change: quote.change,
      changePct: quote.changePct,
      marketTime: quote.time,
      bars: [],
      ageMs: quote.time ? Math.max(0, Date.now() - quote.time) : null,
      live: true,
      feed: 'Yahoo Finance',
    });
  } catch (error) {
    return json({ error: `Live tape unavailable: ${error.message}` }, 503);
  }
}

async function apiStream(url, env) {
  const symbol = (url.searchParams.get('symbol') || '').trim().toUpperCase();
  const headers = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  };

  if (!isSpot(symbol)) return new Response('event: unsupported\ndata: {}\n\n', { headers });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let closed = false;
      const push = (text) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          closed = true;
        }
      };
      const started = Date.now();
      // One upstream fetch per second; keep the total under the free plan's
      // subrequest budget for a single invocation.
      while (!closed && Date.now() - started < 40000) {
        try {
          const tick = (await biquoteTicks([symbol]))[symbol];
          if (tick) push(`data: ${JSON.stringify(tick)}\n\n`);
        } catch {
          /* the next poll retries */
        }
        push(': keep-alive\n\n');
        await sleep(1000);
      }
      closed = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
    cancel() {
      /* the loop notices the closed controller on its next write */
    },
  });
  return new Response(body, { headers });
}

async function apiQuotes(url, env) {
  const requested = [];
  for (const part of (url.searchParams.get('symbols') || '').split(',')) {
    const symbol = part.trim().toUpperCase();
    if (symbol && SYMBOL_RE.test(symbol) && !requested.includes(symbol)) requested.push(symbol);
  }
  if (!requested.length) return json({ results: [] });
  const wanted = requested.slice(0, 15);

  const nairobi = wanted.filter(isNse);
  const spot = wanted.filter((symbol) => !isNse(symbol) && isSpot(symbol));
  const yahoo = [...new Set(wanted.filter((symbol) => !isNse(symbol) && !isSpot(symbol)).map(canonical))];

  try {
    const [board, spotTape, spark] = await Promise.all([
      nairobi.length ? nseBoard(env).catch(() => ({})) : Promise.resolve({}),
      spot.length ? biquoteTicks(spot) : Promise.resolve({}),
      yahoo.length ? yahooSpark(yahoo).catch(() => ({})) : Promise.resolve({}),
    ]);

    const results = [];
    for (const symbol of wanted) {
      const canonicalSymbol = canonical(symbol);
      let quote = null;
      if (isNse(symbol)) {
        const row = board[nseTicker(symbol)];
        if (row) {
          quote = {
            price: row.price,
            previousClose: row.previousClose,
            change: row.change,
            changePct: row.changePct,
            volume: row.volume,
            time: Date.now(),
            live: false,
            stale: true,
            feed: FEED_NSE,
          };
        }
      } else if (isSpot(symbol)) {
        quote = spotTape[symbol] || spark[canonicalSymbol] || null;
      } else {
        quote = spark[canonicalSymbol] || null;
      }
      if (!quote) continue;
      const meta = metaFor(symbol);
      results.push({
        symbol,
        ...quote,
        name: meta.name || symbol,
        exchange: meta.exchange || (isNse(symbol) ? 'NSE' : ''),
        type: meta.type || '',
        live: quote.live ?? !quote.stale,
        spot: quote.feed === FEED_SPOT ? spotMeta(quote) : quote.spot,
      });
    }
    return json({ results });
  } catch (error) {
    return json({ results: [], error: `Could not load quotes: ${error.message}` });
  }
}

async function apiOverview(url, env) {
  const symbol = (url.searchParams.get('symbol') || '').trim().toUpperCase();
  if (!SYMBOL_RE.test(symbol)) return json({ error: 'Invalid or missing symbol.' }, 400);
  try {
    let payload;
    if (isNse(symbol)) {
      const rows = await nseCloses(env, symbol);
      const closes = rows.map((row) => row[1]);
      const tail = closes.slice(-252);
      const last = closes[closes.length - 1];
      const previous = closes.length > 1 ? closes[closes.length - 2] : last;
      const quote = (await nseBoard(env).catch(() => ({})))[nseTicker(symbol)] || {};
      const price = quote.price ?? last;
      const base = quote.previousClose ?? previous;
      const meta = metaFor(symbol);
      return json({
        symbol,
        resolvedSymbol: nseTicker(symbol),
        last: round(price),
        previousClose: round(base),
        change: round(quote.change ?? price - base),
        changePct: round(quote.changePct ?? (base ? ((price - base) / base) * 100 : 0), 3),
        high52: round(Math.max(...tail)),
        low52: round(Math.min(...tail)),
        avgVolume30: 0,
        performance: performanceOf(closes),
        name: meta.name || quote.name || symbol,
        exchange: 'NSE',
        type: 'Equity',
        fetchMs: 0,
        cached: false,
        feed: FEED_NSE,
        delayed: true,
      });
    }

    const chart = await cachedJSON(`overview:${canonical(symbol)}`, 300, () => yahooChart(symbol, '1d', '1y'));
    const closes = chart.candles.map((row) => row[4]);
    const highs = chart.candles.map((row) => row[2]);
    const lows = chart.candles.map((row) => row[3]);
    const tail = (values) => values.slice(-252);
    const last = closes[closes.length - 1];
    const previous = closes.length > 1 ? closes[closes.length - 2] : last;
    const meta = metaFor(symbol);
    payload = {
      symbol,
      resolvedSymbol: canonical(symbol),
      last: round(last),
      previousClose: round(previous),
      change: round(last - previous),
      changePct: round(previous ? ((last - previous) / previous) * 100 : 0, 3),
      high52: round(Math.max(...tail(highs))),
      low52: round(Math.min(...tail(lows))),
      avgVolume30: 0,
      performance: performanceOf(closes),
      name: meta.name || symbol,
      exchange: meta.exchange || '',
      type: meta.type || '',
      fetchMs: 0,
      cached: false,
    };
    const tick = isSpot(symbol) ? (await biquoteTicks([symbol]).catch(() => ({})))[symbol] : null;
    if (tick) {
      const basis = tick.price - payload.last;
      payload.last = round(tick.price);
      payload.previousClose = round(payload.previousClose + basis);
      payload.change = round(payload.last - payload.previousClose);
      payload.changePct = round(payload.previousClose ? (payload.change / payload.previousClose) * 100 : null, 3);
      payload.high52 = round(payload.high52 + basis);
      payload.low52 = round(payload.low52 + basis);
      payload.basis = round(basis);
      payload.feed = tick.feed;
      payload.delayed = Boolean(tick.stale);
      payload.spot = spotMeta(tick);
    }
    return json(payload);
  } catch (error) {
    return json({ error: `Could not load overview: ${error.message}` }, 502);
  }
}
function performanceOf(closes) {
  const last = closes[closes.length - 1];
  const since = (days) => {
    const index = Math.max(0, closes.length - 1 - days);
    const base = closes[index];
    return base ? round((last / base - 1) * 100, 2) : null;
  };
  return { '1W': since(7), '1M': since(30), '3M': since(91), '6M': since(182), YTD: since(365), '1Y': since(365) };
}

async function apiSearch(url) {
  const raw = (url.searchParams.get('q') || '').trim();
  if (!raw) return json({ results: [] });
  const needle = raw.slice(0, 40).toLowerCase();
  const results = [];
  const seen = new Set();
  const add = (symbol, name, exchange, type) => {
    if (!symbol || seen.has(symbol.toUpperCase())) return;
    seen.add(symbol.toUpperCase());
    results.push({ symbol, name: name || symbol, exchange: exchange || '', type: type || '' });
  };
  for (const item of CONFIG.instruments) {
    if (needle.includes(item.symbol.toLowerCase()) || item.name.toLowerCase().includes(needle)) {
      add(item.symbol, item.name, item.exchange, item.type);
    }
  }
  for (const [alias, target] of Object.entries(CONFIG.aliases)) {
    if (!needle.includes(alias.toLowerCase()) && !alias.toLowerCase().includes(needle)) continue;
    const instrument = CONFIG.instruments.find((item) => item.symbol === alias) ||
      CONFIG.instruments.find((item) => item.symbol === target);
    if (instrument) add(instrument.symbol, instrument.name, instrument.exchange, instrument.type);
  }
  try {
    const quotes = await yahooSearch(needle);
    const allowed = new Set(['EQUITY', 'ETF', 'INDEX', 'CRYPTOCURRENCY', 'CURRENCY', 'MUTUALFUND']);
    for (const item of quotes) {
      const type = String(item.quoteType || '').toUpperCase();
      if (type && !allowed.has(type)) continue;
      add(item.symbol, item.shortname || item.longname, item.exchDisp || item.exchange, item.typeDisp || type);
      if (results.length >= 10) break;
    }
  } catch {
    /* static matches are still useful */
  }
  return json({ results: results.slice(0, 10) });
}

const FF_WEEKS = [
  'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
  'https://nfs.faireconomy.media/ff_calendar_nextweek.json',
];
const FF_PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
];

async function fetchCalendarJson(target, attempts) {
  try {
    const response = await fetch(target, {
      headers: { ...YAHOO_HEADERS, Referer: 'https://www.forexfactory.com/' },
      signal: AbortSignal.timeout(9000),
    });
    attempts.push(`${target} -> ${response.status}`);
    if (!response.ok) return [];
    const payload = await response.json();
    const list = Array.isArray(payload) ? payload : payload?.events || [];
    return Array.isArray(list) ? list : [];
  } catch (error) {
    attempts.push(`${target} -> ${error.message}`);
    return [];
  }
}

async function loadFactoryEvents(attempts) {
  const now = Date.now();
  let raw = [];
    for (const target of FF_WEEKS) {
      raw.push(...(await fetchCalendarJson(target, attempts)));
    }
    // ForexFactory sits behind Cloudflare too, so a Worker subrequest is often
    // refused; fall back to public raw proxies before giving up.
  if (!raw.length) {
    for (const proxy of FF_PROXIES) {
      for (const target of FF_WEEKS) {
        raw.push(...(await fetchCalendarJson(proxy(target), attempts)));
      }
      if (raw.length) break;
    }
  }
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    const stamp = Date.parse(String(item.date || item.dt || '').replace('Z', '+00:00'));
    if (!Number.isFinite(stamp)) continue;
    if (stamp < now - 3 * 3600 * 1000 || stamp > now + 8 * 86400 * 1000) continue;
    const currency = String(item.currency || item.country || '').toUpperCase();
    const title = String(item.title || '').trim();
    const key = `${stamp}|${currency}|${title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const centre = CONFIG.centres[currency] || [null, null, currency];
    out.push({
      dt: new Date(stamp).toISOString(),
      timestamp: stamp,
      currency,
      country: centre[2],
      lat: centre[0],
      lon: centre[1],
      impact: String(item.impact || '').trim(),
      title,
      forecast: String(item.forecast || ''),
      previous: String(item.previous || ''),
      minutesUntil: Math.floor((stamp - now) / 60000),
    });
  }
  out.sort((a, b) => a.timestamp - b.timestamp);
  return { events: out, source: raw.length ? 'ForexFactory' : 'ForexFactory (unavailable)' };
}

async function apiFactory(url) {
  const debug = url.searchParams.get('debug') === '1';
  const attempts = [];
  const payload = debug
    ? await loadFactoryEvents(attempts)
    : await cachedJSON('factory-news-v3', 600, () => loadFactoryEvents(attempts));
  const events = payload.events || [];

  return json({
    events,
    source: payload.source || 'ForexFactory',
    generatedAt: Date.now(),
    count: events.length,
    now: Date.now(),
    globe: {
      ready: true,
      url: '/static/data/globe.bin',
      metaUrl: '/static/data/globe.json',
    },
    ...(debug ? { attempts } : {}),
  });
}

async function apiWorkspace(request, env) {
  if (request.method === 'GET') {
    if (!env.WORKSPACE) return json({});
    const stored = await env.WORKSPACE.get('workspace', 'json');
    return json(stored && typeof stored === 'object' ? stored : {});
  }
  if (request.method === 'PUT') {
    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: 'Workspace payload must be a JSON object.' }, 400);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json({ error: 'Workspace payload must be a JSON object.' }, 400);
    }
    const encoded = JSON.stringify(payload);
    if (encoded.length > 512000) return json({ error: 'Workspace is too large.' }, 413);
    const savedAt = Date.now();
    payload.savedAt = savedAt;
    if (!env.WORKSPACE) return json({ error: 'Workspace storage is not configured.' }, 500);
    await env.WORKSPACE.put('workspace', JSON.stringify(payload));
    return json({ ok: true, savedAt });
  }
  return json({ error: 'Method not allowed.' }, 405);
}

/* ------------------------------------------------------------------- router */

async function handleApi(request, url, env) {
  const path = url.pathname;
  try {
    if (path === '/api/meta') return await apiMeta();
    if (path === '/api/history') return await apiHistory(url, env);
    if (path === '/api/live') return await apiLive(url, env);
    if (path === '/api/stream') return await apiStream(url, env);
    if (path === '/api/quotes') return await apiQuotes(url, env);
    if (path === '/api/overview') return await apiOverview(url, env);
    if (path === '/api/search') return await apiSearch(url);
    if (path === '/api/factory') return await apiFactory(url);
    if (path === '/api/workspace') return await apiWorkspace(request, env);
    if (path === '/health') return json({ ok: true, runtime: 'cloudflare-workers' });
    return json({ error: 'Not found.' }, 404);
  } catch (error) {
    return json({ error: String(error?.message || error) }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return json({ ok: true, runtime: 'cloudflare-workers' });
    if (url.pathname.startsWith('/api/')) return handleApi(request, url, env);

    const asset = await env.ASSETS.fetch(request);
    if (asset.status === 404 && !url.pathname.startsWith('/static/') && !url.pathname.includes('.')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    }
    const response = new Response(asset.body, asset);
    if (url.pathname.startsWith('/static/')) {
      response.headers.set('Cache-Control', 'public, max-age=300');
    }
    response.headers.set('X-Content-Type-Options', 'nosniff');
    return response;
  },
};
