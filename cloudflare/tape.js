/**
 * Shared Deriv tape.
 *
 * Deriv's public gateway rejects a lot of short-lived connections, and the
 * chart polls /api/live several times a second, so a socket per request is not
 * viable. This Durable Object owns exactly one WebSocket for the whole
 * deployment: candles, ticks, watchlist quotes and the SSE stream all share it,
 * which is how app.py's background tape behaves.
 */

import CONFIG from './config.js';

const DERIV_URL = 'https://api.derivws.com/trading/v1/options/ws/public';
const FEED = 'Deriv · synthetic';
const RANGE_DAYS = { '1d': 1, '5d': 5, '1mo': 31, '3mo': 92, '6mo': 183, ytd: 366, '1y': 366, '2y': 731, '5y': 1826, max: 0 };
const INTRADAY_BARS = { '1m': 1440, '5m': 288, '15m': 96, '30m': 48, '1h': 24 };
const GRANULARITY = { '1m': 60, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '1d': 86400, '1wk': 86400, '1mo': 86400 };
const HISTORY_CAP = { '1m': 2000, '5m': 2000, '15m': 2000, '30m': 2000, '1h': 2000, '1d': 366 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const round = (value, digits = 6) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const scale = 10 ** digits;
  return Math.round(number * scale) / scale;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function digitsOf(pipSize) {
  const pip = Number(pipSize) || 0.01;
  if (pip >= 1) return Math.max(0, Math.min(8, Math.round(pip)));
  if (pip > 0) return Math.max(0, Math.min(8, -Math.round(Math.log10(pip))));
  return 2;
}

function aggregate(rows, seconds) {
  const buckets = new Map();
  for (const [stamp, open, high, low, close] of rows) {
    const slot = Math.floor(stamp / 1000 / seconds) * seconds * 1000;
    const row = buckets.get(slot);
    if (!row) buckets.set(slot, [slot, open, high, low, close, 0]);
    else {
      row[2] = Math.max(row[2], high);
      row[3] = Math.min(row[3], low);
      row[4] = close;
    }
  }
  return [...buckets.entries()].sort((a, b) => a[0] - b[0]).map((entry) => entry[1]);
}

export class SynthTape {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.socket = null;
    this.connecting = null;
    this.requestId = 0;
    this.waiters = new Map();
    this.ticks = new Map();
    this.previous = new Map();
    this.subscribed = new Set();
    this.streams = new Set();
    this.lastActivity = Date.now();
    this.pipSizes = new Map();
    this.cooldownUntil = 0;
    this.connects = 0;
    this.closes = 0;
    this.rateLimitHits = 0;
    this.lastCloseReason = null;
    this.lastError = null;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const action = url.pathname.replace(/^\/+/, '');
    this.lastActivity = Date.now();
    try {
      await this.state.storage.setAlarm(Date.now() + 120000);
    } catch {
      /* alarms are best-effort */
    }
    try {
      if (action === 'candles') return await this.candles(url);
      if (action === 'tick') return await this.tick(url);
      if (action === 'quotes') return await this.quotes(url);
      if (action === 'stream') return this.stream(url);
      if (action === 'diag')
        return json({
          hasSocket: Boolean(this.socket),
          connects: this.connects,
          closes: this.closes,
          lastCloseReason: this.lastCloseReason,
          lastError: this.lastError || null,
          cooldownMs: Math.max(0, this.cooldownUntil - Date.now()),
          rateLimitHits: this.rateLimitHits,
          subscribed: [...this.subscribed],
          ticks: this.ticks.size,
        });
      return json({ error: 'Not found.' }, 404);
    } catch (error) {
      return json({ error: String(error?.message || error) }, 502);
    }
  }

  async alarm() {
    // Ping the gateway while a socket is open and keep the object warm; an
    // idle tape closes itself after ten minutes without traffic.
    if (this.socket) {
      try {
        this.socket.send(JSON.stringify({ ping: 1 }));
      } catch {
        /* the close handler will clear the socket */
      }
    }
    if (this.socket || Date.now() - this.lastActivity < 600000) {
      await this.state.storage.setAlarm(Date.now() + 30000);
      return;
    }
    this.close();
  }

  close() {
    this.subscribed.clear();
    for (const stream of this.streams) {
      try {
        stream.controller.close();
      } catch {
        /* already closed */
      }
    }
    this.streams.clear();
    try {
      this.socket?.close();
    } catch {
      /* already closed */
    }
    this.socket = null;
    for (const waiter of this.waiters.values()) waiter.reject(new Error('Deriv socket closed'));
    this.waiters.clear();
  }

  codeOf(symbol) {
    return CONFIG.deriv[String(symbol || '').toUpperCase()];
  }

  async connect() {
    // One long-lived socket for the whole deployment: reopening per request is
    // what makes Deriv answer 429, so the socket is only replaced after it
    // closes (onClose clears it).
    if (this.socket) return this.socket;
    if (this.connecting) return this.connecting;
    if (Date.now() < this.cooldownUntil) throw new Error('Deriv is cooling down after a rate limit');
    this.connecting = (async () => {
      let lastError = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await fetch(DERIV_URL, {
            headers: { Upgrade: 'websocket', Origin: 'https://api.derivws.com' },
            signal: AbortSignal.timeout(12000),
          });
          const socket = response.webSocket;
          if (!socket) {
            let detail = '';
            try {
              detail = (await response.text()).slice(0, 160).replace(/\s+/g, ' ');
            } catch {
              /* body is optional */
            }
            this.lastError = `${response.status} ${response.headers.get('cf-mitigated') || ''} ${detail}`.trim();
            if (response.status === 429) {
              this.rateLimitHits += 1;
              this.cooldownUntil = Date.now() + Math.min(600000, 60000 * 2 ** (this.rateLimitHits - 1));
              throw new Error('Deriv rate limited the feed (429)');
            }
            throw new Error(`Deriv refused the upgrade (${response.status})`);
          }
          socket.accept();
          socket.addEventListener('message', (event) => this.onMessage(event));
          socket.addEventListener('close', () => this.onClose(socket));
          this.socket = socket;
          this.connects += 1;
          this.rateLimitHits = 0;
          this.subscribed.clear();
          try {
            await this.state.storage.setAlarm(Date.now() + 30000);
          } catch {
            /* alarms are best-effort */
          }
          return socket;
        } catch (error) {
          lastError = error;
          if (/429|too many/i.test(String(error?.message || ''))) break;
          await sleep(300 * (attempt + 1));
        }
      }
      throw lastError || new Error('Deriv socket unavailable');
    })();
    try {
      return await this.connecting;
    } finally {
      this.connecting = null;
    }
  }

  onClose(socket) {
    if (this.socket !== socket) return;
    this.socket = null;
    this.closes += 1;
    this.lastCloseReason = socket.readyState;
    this.subscribed.clear();
    for (const waiter of this.waiters.values()) waiter.reject(new Error('Deriv socket closed'));
    this.waiters.clear();
  }

  onMessage(event) {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    const waiter = message.req_id !== undefined ? this.waiters.get(message.req_id) : null;
    if (message.error && waiter) {
      this.waiters.delete(message.req_id);
      waiter.reject(new Error(message.error.message || 'Deriv error'));
      return;
    }
    if (message.tick) this.storeTick(message.tick);
    if (waiter && message.msg_type === waiter.msgType) {
      this.waiters.delete(message.req_id);
      waiter.resolve(message);
    }
  }

  storeTick(tick) {
    const code = tick?.symbol;
    if (!code) return;
    const symbol = Object.keys(CONFIG.deriv).find((key) => CONFIG.deriv[key] === code);
    const price = Number(tick.quote);
    if (!symbol || !(price > 0)) return;
    const pip = Number(tick.pip_size);
    if (pip > 0) this.pipSizes.set(symbol, pip);
    const digits = digitsOf(this.pipSizes.get(symbol));
    const bid = Number(tick.bid);
    const ask = Number(tick.ask);
    const previous = this.previous.get(symbol) ?? null;
    const stamp = tick.epoch !== undefined ? Number(tick.epoch) * 1000 : Date.now();
    const change = previous ? price - previous : null;
    const record = {
      symbol,
      price: round(price, digits),
      bid: Number.isFinite(bid) ? round(bid, digits) : null,
      ask: Number.isFinite(ask) ? round(ask, digits) : null,
      spread: Number.isFinite(bid) && Number.isFinite(ask) ? round(ask - bid, digits) : null,
      previousClose: previous ? round(previous, digits) : null,
      change: change === null ? null : round(change, digits),
      changePct: change !== null && previous ? round((change / previous) * 100, 4) : null,
      timestamp: stamp,
      receivedAt: Date.now(),
      ageMs: Math.max(0, Date.now() - stamp),
      marketState: 'open',
      stale: false,
      source: 'Deriv',
      feed: FEED,
      digits,
    };
    this.ticks.set(symbol, record);
    // The daily close is only needed once per symbol; warm it after the first tick.
    if (!this.previous.has(symbol) && !this.previousLoading?.has(symbol)) {
      this.loadPreviousClose(symbol);
    }
    for (const stream of this.streams) {
      if (stream.symbol !== symbol) continue;
      try {
        stream.controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(record)}\n\n`));
      } catch {
        this.streams.delete(stream);
      }
    }
  }

  loadPreviousClose(symbol) {
    if (!this.previousLoading) this.previousLoading = new Set();
    if (this.previousLoading.has(symbol)) return;
    this.previousLoading.add(symbol);
    this.candleRows(symbol, '1d', '5d')
      .then((rows) => {
        const previous = rows.length >= 2 ? rows[rows.length - 2][4] : rows.length ? rows[0][1] : null;
        if (previous) this.previous.set(symbol, previous);
      })
      .catch(() => {})
      .finally(() => this.previousLoading.delete(symbol));
  }

  async request(payload, msgType, timeoutMs = 15000) {
    const socket = await this.connect();
    const reqId = (this.requestId += 1);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters.delete(reqId);
        reject(new Error('Deriv timed out'));
      }, timeoutMs);
      this.waiters.set(reqId, {
        msgType,
        resolve: (message) => {
          clearTimeout(timer);
          resolve(message);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      socket.send(JSON.stringify({ ...payload, req_id: reqId }));
    });
  }

  async candleRows(symbol, intervalKey, range) {
    const code = this.codeOf(symbol);
    if (!code) throw new Error('Not a Deriv symbol');
    const granularity = GRANULARITY[intervalKey] || 86400;
    const cap = HISTORY_CAP[intervalKey] ?? 366;
    let count;
    if (INTRADAY_BARS[intervalKey]) {
      const days = RANGE_DAYS[range] || 1;
      count = Math.min(cap, INTRADAY_BARS[intervalKey] * days);
    } else if (range === 'max') {
      count = cap;
    } else {
      const days = RANGE_DAYS[range] || 366;
      if (intervalKey === '1wk') count = Math.min(cap, Math.floor(days / 7) + 8);
      else if (intervalKey === '1mo') count = Math.min(cap, Math.floor(days / 30) + 3);
      else count = Math.min(cap, days + 1);
    }
    if (intervalKey === '1wk') count = Math.min(366, count * 7);
    if (intervalKey === '1mo') count = Math.min(366, count * 31);

    const message = await this.request(
      {
        ticks_history: code,
        adjust_start_time: 1,
        count: Math.max(1, Math.min(5000, count)),
        end: 'latest',
        granularity,
        style: 'candles',
      },
      'candles',
    );
    let rows = (message.candles || [])
      .map((bar) => [Number(bar.epoch) * 1000, round(bar.open), round(bar.high), round(bar.low), round(bar.close), 0])
      .filter((row) => row.slice(1, 5).every((value) => value !== null) && Number.isFinite(row[0]));
    if (intervalKey === '1wk') return aggregate(rows, 7 * 86400);
    if (intervalKey === '1mo') return aggregate(rows, 30 * 86400);
    return rows.slice(-count);
  }

  async candles(url) {
    const symbol = (url.searchParams.get('symbol') || '').toUpperCase();
    const intervalKey = url.searchParams.get('interval') || '1d';
    const range = url.searchParams.get('range') || '6mo';
    const key = `candles:${symbol}:${intervalKey}:${range}`;
    try {
      const rows = await this.candleRows(symbol, intervalKey, range);
      if (rows.length) {
        // Keep a copy so a throttled gateway still paints the chart; Deriv
        // rate limits connection attempts per IP and Cloudflare's egress is
        // shared, so this happens occasionally even with one socket.
        this.state.waitUntil(
          this.env.WORKSPACE.put(key, JSON.stringify(rows), { expirationTtl: 21600 }).catch(() => {}),
        );
      }
      return json({ candles: rows });
    } catch (error) {
      const stale = await this.env.WORKSPACE.get(key, 'json').catch(() => null);
      if (Array.isArray(stale) && stale.length) return json({ candles: stale, cached: true, delayed: true });
      throw error;
    }
  }

  async tick(url) {
    const symbol = (url.searchParams.get('symbol') || '').toUpperCase();
    const code = this.codeOf(symbol);
    if (!code) return json({ error: 'Not a Deriv symbol' }, 400);
    const known = this.ticks.get(symbol);
    try {
      await this.ensureSubscribed(symbol);
    } catch (error) {
      // While the gateway is throttling handshakes the last tick is still far
      // better than an empty chart.
      if (known) return json({ tick: known });
      throw error;
    }
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const tick = this.ticks.get(symbol);
      if (tick) return json({ tick });
      await sleep(80);
    }
    return json({ error: 'Deriv feed unavailable for this symbol.' }, 503);
  }

  async quotes(url) {
    const symbols = (url.searchParams.get('symbols') || '')
      .split(',')
      .map((symbol) => symbol.trim().toUpperCase())
      .filter(Boolean);
    for (const symbol of symbols) {
      try {
        await this.ensureSubscribed(symbol);
      } catch {
        /* keep whatever ticks are already cached */
      }
    }
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if (symbols.every((symbol) => this.ticks.has(symbol))) break;
      await sleep(80);
    }
    const out = {};
    for (const symbol of symbols) {
      const tick = this.ticks.get(symbol);
      if (tick) out[symbol] = tick;
    }
    return json({ ticks: out });
  }

  async ensureSubscribed(symbol) {
    const code = this.codeOf(symbol);
    if (!code) return;
    const socket = await this.connect();
    if (this.subscribed.has(symbol)) return;
    this.subscribed.add(symbol);
    socket.send(JSON.stringify({ ticks: code, subscribe: 1, req_id: (this.requestId += 1) }));
  }

  async stream(url) {
    const symbol = (url.searchParams.get('symbol') || '').toUpperCase();
    if (!this.codeOf(symbol)) return json({ error: 'Not a Deriv symbol' }, 400);
    // The subscription has to exist before the response starts: once the
    // request ends the outbound socket is gone, and ticks have to flow for the
    // whole 55s the stream is open.
    try {
      await this.ensureSubscribed(symbol);
    } catch {
      return json({ error: 'Deriv feed unavailable for this symbol.' }, 503);
    }
    const entry = { symbol, controller: null };
    const body = new ReadableStream({
      start: (controller) => {
        entry.controller = controller;
        this.streams.add(entry);
        const beat = setInterval(() => {
          try {
            controller.enqueue(new TextEncoder().encode(': keep-alive\n\n'));
          } catch {
            clearInterval(beat);
            this.streams.delete(entry);
          }
        }, 10000);
        setTimeout(() => {
          clearInterval(beat);
          this.streams.delete(entry);
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }, 240000);
      },
      cancel: () => {
        this.streams.delete(entry);
      },
    });
    return new Response(body, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  }
}
