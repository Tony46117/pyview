"""Deriv synthetic-index market data.

Deriv's Boom, Crash, Step, Jump, Range Break, Bull/Bear and Volatility indices
are only published through Deriv's WebSocket API.  The legacy host
``ws.derivws.com`` is unreachable from many networks, but the current public
gateway ``wss://api.derivws.com/trading/v1/options/ws/public`` is served over
plain HTTPS with no authentication, so the feed is implemented here as a small
self-contained WebSocket client instead of pulling in another dependency.

`SYMBOLS` maps the short symbols the app shows to the codes Deriv expects, and
`candles` / `overview` / `tape` return payloads shaped exactly like the Yahoo
ones in app.py so the rest of the app does not need to know the difference.
"""

from __future__ import annotations

import base64
import json
import logging
import math
import os
import random
import socket
import ssl
import struct
import threading
import time

log = logging.getLogger("pyview.deriv")

HOST = os.environ.get("PYVIEW_DERIV_HOST", "api.derivws.com")
PATH = os.environ.get("PYVIEW_DERIV_PATH", "/trading/v1/options/ws/public")
CONNECT_TIMEOUT = 12.0
REQUEST_TIMEOUT = 20.0
FEED = "Deriv · synthetic"
MAX_COUNT = 5000

# app symbol -> (Deriv code, display name)
_SYNTHETICS = [
    ("BOOM50", "BOOM50", "Boom 50 Index"),
    ("BOOM99", "BOOM99", "Boom 99 Index"),
    ("BOOM100", "BOOM100", "Boom 100 Index"),
    ("BOOM150", "BOOM150N", "Boom 150 Index"),
    ("BOOM200", "BOOM200", "Boom 200 Index"),
    ("BOOM300", "BOOM300N", "Boom 300 Index"),
    ("BOOM500", "BOOM500", "Boom 500 Index"),
    ("BOOM600", "BOOM600", "Boom 600 Index"),
    ("BOOM900", "BOOM900", "Boom 900 Index"),
    ("BOOM1000", "BOOM1000", "Boom 1000 Index"),
    ("CRASH50", "CRASH50", "Crash 50 Index"),
    ("CRASH99", "CRASH99", "Crash 99 Index"),
    ("CRASH100", "CRASH100", "Crash 100 Index"),
    ("CRASH150", "CRASH150N", "Crash 150 Index"),
    ("CRASH200", "CRASH200", "Crash 200 Index"),
    ("CRASH300", "CRASH300N", "Crash 300 Index"),
    ("CRASH500", "CRASH500", "Crash 500 Index"),
    ("CRASH600", "CRASH600", "Crash 600 Index"),
    ("CRASH900", "CRASH900", "Crash 900 Index"),
    ("CRASH1000", "CRASH1000", "Crash 1000 Index"),
    ("STEP100", "stpRNG", "Step Index 100"),
    ("STEP200", "stpRNG2", "Step Index 200"),
    ("STEP300", "stpRNG3", "Step Index 300"),
    ("STEP400", "stpRNG4", "Step Index 400"),
    ("STEP500", "stpRNG5", "Step Index 500"),
    ("JUMP10", "JD10", "Jump 10 Index"),
    ("JUMP25", "JD25", "Jump 25 Index"),
    ("JUMP50", "JD50", "Jump 50 Index"),
    ("JUMP75", "JD75", "Jump 75 Index"),
    ("JUMP100", "JD100", "Jump 100 Index"),
    ("RANGE100", "RB100", "Range Break 100 Index"),
    ("RANGE200", "RB200", "Range Break 200 Index"),
    ("BULL", "RDBULL", "Bull Market Index"),
    ("BEAR", "RDBEAR", "Bear Market Index"),
    ("VOL10", "R_10", "Volatility 10 Index"),
    ("VOL25", "R_25", "Volatility 25 Index"),
    ("VOL50", "R_50", "Volatility 50 Index"),
    ("VOL75", "R_75", "Volatility 75 Index"),
    ("VOL100", "R_100", "Volatility 100 Index"),
    ("VOL10S", "1HZ10V", "Volatility 10 (1s) Index"),
    ("VOL15S", "1HZ15V", "Volatility 15 (1s) Index"),
    ("VOL25S", "1HZ25V", "Volatility 25 (1s) Index"),
    ("VOL30S", "1HZ30V", "Volatility 30 (1s) Index"),
    ("VOL50S", "1HZ50V", "Volatility 50 (1s) Index"),
    ("VOL75S", "1HZ75V", "Volatility 75 (1s) Index"),
    ("VOL90S", "1HZ90V", "Volatility 90 (1s) Index"),
    ("VOL100S", "1HZ100V", "Volatility 100 (1s) Index"),
]

SYMBOLS = {app: code for app, code, _name in _SYNTHETICS}
NAMES = {app: name for app, _code, name in _SYNTHETICS}
META = [(app, name, "DERIV", "Synthetic") for app, name in NAMES.items()]


def is_deriv(symbol: str) -> bool:
    return str(symbol or "").upper() in SYMBOLS


def _code(symbol: str) -> str:
    return SYMBOLS[str(symbol).upper()]


# ---------------------------------------------------------------------------
# Minimal WebSocket client (RFC 6455, text frames only)
# ---------------------------------------------------------------------------


class _Socket:
    def __init__(self, sock, buffer=b""):
        self.sock = sock
        self.buffer = buffer

    def _read(self, size):
        while len(self.buffer) < size:
            chunk = self.sock.recv(max(4096, size - len(self.buffer)))
            if not chunk:
                raise ConnectionError("Deriv closed the connection")
            self.buffer += chunk
        data, self.buffer = self.buffer[:size], self.buffer[size:]
        return data

    def _frame(self):
        first, second = self._read(2)
        fin = bool(first & 0x80)
        opcode = first & 0x0F
        masked = bool(second & 0x80)
        length = second & 0x7F
        if length == 126:
            length = struct.unpack(">H", self._read(2))[0]
        elif length == 127:
            length = struct.unpack(">Q", self._read(8))[0]
        mask = self._read(4) if masked else None
        payload = self._read(length) if length else b""
        if mask:
            payload = bytes(byte ^ mask[index % 4] for index, byte in enumerate(payload))
        return fin, opcode, payload

    def send(self, text):
        data = text.encode("utf-8")
        mask = os.urandom(4)
        masked = bytes(byte ^ mask[index % 4] for index, byte in enumerate(data))
        header = bytearray([0x81])
        length = len(data)
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header += struct.pack(">H", length)
        else:
            header.append(0x80 | 127)
            header += struct.pack(">Q", length)
        self.sock.sendall(bytes(header) + mask + masked)

    def send_json(self, payload):
        self.send(json.dumps(payload, separators=(",", ":")))

    def recv(self, timeout=None):
        """Next complete text message, answering pings and close frames."""
        if timeout is not None:
            self.sock.settimeout(timeout)
        chunks = []
        while True:
            fin, opcode, payload = self._frame()
            if opcode == 0x8:
                raise ConnectionError("Deriv sent a close frame")
            if opcode == 0x9:
                self._pong(payload)
                continue
            if opcode == 0xA:
                continue
            chunks.append(payload)
            if not fin:
                continue
            self.sock.settimeout(None)
            return b"".join(chunks).decode("utf-8", "replace")

    def _pong(self, payload):
        mask = os.urandom(4)
        masked = bytes(byte ^ mask[index % 4] for index, byte in enumerate(payload))
        header = bytearray([0x8A, 0x80 | len(payload)])
        self.sock.sendall(bytes(header) + mask + masked)

    def close(self):
        try:
            self.sock.close()
        except OSError:
            pass


def _connect(timeout=CONNECT_TIMEOUT):
    key = base64.b64encode(os.urandom(16)).decode("ascii")
    request = (
        f"GET {PATH} HTTP/1.1\r\n"
        f"Host: {HOST}\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        f"Sec-WebSocket-Key: {key}\r\n"
        "Sec-WebSocket-Version: 13\r\n"
        f"Origin: https://{HOST}\r\n"
        "\r\n"
    )
    raw = socket.create_connection((HOST, 443), timeout=timeout)
    raw.settimeout(timeout)
    sock = ssl.create_default_context().wrap_socket(raw, server_hostname=HOST)
    sock.sendall(request.encode("ascii"))
    response = b""
    while b"\r\n\r\n" not in response:
        chunk = sock.recv(4096)
        if not chunk:
            raise ConnectionError("Deriv closed the connection during the handshake")
        response += chunk
        if len(response) > 65536:
            raise ConnectionError("Deriv handshake response too large")
    head, _, rest = response.partition(b"\r\n\r\n")
    status = head.split(b"\r\n", 1)[0].decode("ascii", "replace")
    if " 101 " not in f" {status} ":
        raise ConnectionError(f"Deriv refused the WebSocket upgrade: {status}")
    return _Socket(sock, rest)


def _request(payload, msg_type, timeout=REQUEST_TIMEOUT):
    payload = {**payload, "req_id": random.randint(1, 2**31 - 1)}
    conn = _connect()
    try:
        conn.send_json(payload)
        deadline = time.time() + timeout
        while time.time() < deadline:
            message = json.loads(conn.recv(timeout=max(1.0, deadline - time.time())))
            if message.get("error"):
                error = message["error"]
                raise RuntimeError(error.get("message") if isinstance(error, dict) else str(error))
            if message.get("msg_type") == msg_type:
                return message
        raise TimeoutError(f"Deriv did not answer {msg_type} in time")
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Candle history
# ---------------------------------------------------------------------------

# Deriv bars are aligned to the granularity and run 24/7, so a range maps to a
# fixed bar count.  1w/1m are rebuilt from daily bars because Deriv stops at 1d.
_RANGE_DAYS = {
    "1d": 1,
    "5d": 5,
    "1mo": 31,
    "3mo": 92,
    "6mo": 183,
    "ytd": 366,
    "1y": 366,
    "2y": 731,
    "5y": 1826,
    "max": 0,
}
_INTRADAY_BARS = {"1m": 1440, "5m": 288, "15m": 96, "30m": 48, "1h": 24}
_GRANULARITY = {
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "30m": 1800,
    "1h": 3600,
    "1d": 86400,
    "1wk": 86400,
    "1mo": 86400,
}
# Deriv keeps a rolling window per granularity: 2000 intraday bars and one year
# of daily bars, so asking for more only wastes bandwidth.
_HISTORY_CAP = {"1m": 2000, "5m": 2000, "15m": 2000, "30m": 2000, "1h": 2000, "1d": 366}

_cache: dict[tuple, tuple[float, dict]] = {}
_cache_lock = threading.Lock()


def _cache_ttl(interval):
    if interval in ("1m", "5m"):
        return 4.0
    if interval in _INTRADAY_BARS:
        return 10.0
    return 60.0


def _cache_get(key, ttl):
    with _cache_lock:
        item = _cache.get(key)
    if item and time.time() - item[0] <= ttl:
        return item[1]
    return None


def _cache_peek(key):
    with _cache_lock:
        item = _cache.get(key)
    return item[1] if item else None


def _cache_set(key, value):
    with _cache_lock:
        _cache[key] = (time.time(), value)


def _fetch_candles(code, granularity, count):
    count = max(1, min(MAX_COUNT, int(count)))
    message = _request(
        {
            "ticks_history": code,
            "adjust_start_time": 1,
            "count": count,
            "end": "latest",
            "granularity": granularity,
            "style": "candles",
        },
        "candles",
    )
    candles = []
    for bar in message.get("candles") or []:
        try:
            row = [
                int(bar["epoch"]) * 1000,
                round(float(bar["open"]), 6),
                round(float(bar["high"]), 6),
                round(float(bar["low"]), 6),
                round(float(bar["close"]), 6),
                0,
            ]
        except (KeyError, TypeError, ValueError):
            continue
        if None not in row[1:5]:
            candles.append(row)
    return candles, message.get("pip_size")


def _aggregate(candles, seconds):
    """Fold bars into fixed-width buckets (weeks, months) anchored on epoch."""
    buckets: dict[int, list] = {}
    for stamp, open_, high, low, close, _volume in candles:
        slot = (stamp // 1000 // seconds) * seconds * 1000
        row = buckets.get(slot)
        if row is None:
            buckets[slot] = [slot, open_, high, low, close, 0]
        else:
            row[2] = max(row[2], high)
            row[3] = min(row[3], low)
            row[4] = close
    return [buckets[key] for key in sorted(buckets)]


def _bar_count(interval, rng):
    cap = _HISTORY_CAP.get(interval, 366)
    if interval in _INTRADAY_BARS:
        days = _RANGE_DAYS.get(rng, 1) or 30
        return min(cap, _INTRADAY_BARS[interval] * days)
    if rng == "max":
        return cap
    days = _RANGE_DAYS.get(rng, 366)
    if interval == "1wk":
        return min(cap, (days // 7) + 8)
    if interval == "1mo":
        return min(cap, (days // 30) + 3)
    return min(cap, days + 1)


def candles(symbol: str, interval: str, rng: str):
    """Candles shaped like the Yahoo payload used by /api/history."""
    symbol = str(symbol).upper()
    key = (symbol, interval, rng)
    cached = _cache_get(key, _cache_ttl(interval))
    if cached is not None:
        return {**cached, "cached": True}

    started = time.perf_counter()
    granularity = _GRANULARITY.get(interval, 86400)
    count = _bar_count(interval, rng)
    # Weekly/monthly are aggregated from daily bars, so ask for enough days.
    if interval == "1wk":
        count = min(366, count * 7)
    elif interval == "1mo":
        count = min(366, count * 31)
    rows, pip = _fetch_candles(_code(symbol), granularity, count)
    if interval == "1wk":
        rows = _aggregate(rows, 7 * 86400)
    elif interval == "1mo":
        rows = _aggregate(rows, 30 * 86400)
    if not rows:
        raise LookupError(f"Deriv returned no candles for {symbol}.")

    payload = {
        "symbol": symbol,
        "resolvedSymbol": symbol,
        "interval": interval,
        "range": rng,
        "timezone": "UTC",
        "fetchMs": round((time.perf_counter() - started) * 1000, 1),
        "cached": False,
        "candles": rows[-count:] if interval not in ("1wk", "1mo") else rows,
        "pipSize": pip,
        "feed": FEED,
        "delayed": False,
        "source": "deriv",
    }
    _cache_set(key, payload)
    return payload


def overview(symbol: str):
    """52-week style summary derived from the daily bars."""
    symbol = str(symbol).upper()
    key = ("overview", symbol)
    cached = _cache_get(key, 300.0)
    if cached is not None:
        return {**cached, "cached": True}

    daily = candles(symbol, "1d", "1y")["candles"]
    if not daily:
        raise LookupError(f"No daily history for {symbol}.")
    closes = [row[4] for row in daily]
    high = max(row[2] for row in daily)
    low = min(row[3] for row in daily)
    last = closes[-1]
    previous = closes[-2] if len(closes) > 1 else last

    def change_since(days):
        index = len(closes) - 1 - days
        if index < 0:
            index = 0
        base = closes[index]
        return round((last / base - 1) * 100, 2) if base else None

    payload = {
        "symbol": symbol,
        "resolvedSymbol": symbol,
        "last": last,
        "previousClose": previous,
        "change": round(last - previous, 6),
        "changePct": round(((last - previous) / previous * 100) if previous else 0, 3),
        "high52": high,
        "low52": low,
        "avgVolume30": 0,
        "performance": {
            "1W": change_since(7),
            "1M": change_since(30),
            "3M": change_since(91),
            "6M": change_since(182),
            "YTD": change_since(365),
            "1Y": change_since(365),
        },
        "name": NAMES.get(symbol, symbol),
        "exchange": "DERIV",
        "type": "Synthetic",
        "fetchMs": 0,
        "cached": False,
        "feed": FEED,
        "delayed": False,
    }
    _cache_set(key, payload)
    return payload


# ---------------------------------------------------------------------------
# Live tick tape
# ---------------------------------------------------------------------------

SPOT_IDLE = 180.0


class DerivTape:
    """One shared WebSocket carrying every symbol the app is watching."""

    def __init__(self):
        self.lock = threading.Lock()
        self.subscriptions: dict[str, float] = {}
        self.ticks: dict[str, dict] = {}
        self.thread = None
        self._previous: dict[str, tuple[float, float | None]] = {}
        self._previous_pending: set[str] = set()

    def subscribe(self, symbol):
        symbol = str(symbol or "").upper()
        if symbol not in SYMBOLS:
            return False
        with self.lock:
            self.subscriptions[symbol] = time.time()
        self.start()
        return True

    def start(self):
        with self.lock:
            if self.thread and self.thread.is_alive():
                return
            self.thread = threading.Thread(target=self._loop, name="deriv-tape", daemon=True)
            self.thread.start()

    def peek(self, symbol):
        with self.lock:
            tick = self.ticks.get(str(symbol or "").upper())
        return dict(tick) if tick else None

    def snapshot(self, symbol):
        symbol = str(symbol or "").upper()
        if not self.subscribe(symbol):
            return None
        tick = self.peek(symbol)
        if tick is None:
            # First request for this symbol: give the feed a few seconds to
            # answer the subscribe so the caller does not get an empty chart on
            # the first paint.
            for _ in range(100):
                time.sleep(0.05)
                tick = self.peek(symbol)
                if tick is not None:
                    break
        return tick

    def quotes(self, symbols, timeout=4.0):
        """Ticks for a whole watchlist over the one shared connection."""
        symbols = [str(symbol or "").upper() for symbol in symbols]
        symbols = [symbol for symbol in symbols if symbol in SYMBOLS]
        for symbol in symbols:
            self.subscribe(symbol)
        result: dict[str, dict] = {}
        deadline = time.time() + timeout
        while True:
            for symbol in symbols:
                if symbol in result:
                    continue
                tick = self.peek(symbol)
                if tick:
                    result[symbol] = tick
            if len(result) >= len(symbols) or time.time() >= deadline:
                return result
            time.sleep(0.05)

    # -- internals ---------------------------------------------------------

    def _previous_close(self, symbol):
        """Cached previous close, or None while a background fetch runs.

        The daily-bar request takes a second or two, so it must never block the
        tick loop: a fresh symbol would otherwise delay every other symbol's
        ticks and the first /api/live would come back empty.
        """
        with self.lock:
            item = self._previous.get(symbol)
            if item and time.time() - item[0] < 300:
                return item[1]
            if symbol in self._previous_pending:
                return None
            self._previous_pending.add(symbol)
        threading.Thread(
            target=self._load_previous_close, args=(symbol,), name=f"deriv-prev-{symbol}", daemon=True
        ).start()
        return None

    def _load_previous_close(self, symbol):
        previous = None
        try:
            rows, _pip = _fetch_candles(_code(symbol), 86400, 2)
            if len(rows) >= 2:
                previous = rows[-2][4]
            elif rows:
                previous = rows[-1][1]
        except Exception as exc:  # the feed keeps streaming without a baseline
            log.debug("previous close for %s failed: %s", symbol, exc)
        with self.lock:
            self._previous[symbol] = (time.time(), previous)
            self._previous_pending.discard(symbol)

    def _loop(self):
        backoff = 1.0
        while True:
            now = time.time()
            with self.lock:
                for symbol, seen in list(self.subscriptions.items()):
                    if now - seen > SPOT_IDLE:
                        self.subscriptions.pop(symbol, None)
                        self.ticks.pop(symbol, None)
                        self._previous.pop(symbol, None)
                active = sorted(self.subscriptions)
            if not active:
                time.sleep(0.5)
                continue
            try:
                self._run(active)
                backoff = 1.0
            except Exception as exc:
                log.info("Deriv tick feed reconnecting: %s", exc)
                time.sleep(backoff)
                backoff = min(30.0, backoff * 2)

    def _run(self, active):
        conn = _connect()
        try:
            for index, symbol in enumerate(active, start=1):
                conn.send_json({"ticks": _code(symbol), "subscribe": 1, "req_id": index})
            last_check = time.time()
            while True:
                try:
                    message = json.loads(conn.recv(timeout=15))
                except socket.timeout:
                    conn.send_json({"ping": 1, "req_id": 0})
                    continue
                if message.get("error"):
                    error = message["error"]
                    log.info("Deriv feed error: %s", error)
                    continue
                tick = message.get("tick")
                if isinstance(tick, dict) and tick.get("symbol"):
                    self._store(tick)
                now = time.time()
                if now - last_check > 3.0:
                    last_check = now
                    with self.lock:
                        current = sorted(self.subscriptions)
                    if set(current) != set(active):
                        return
        finally:
            conn.close()

    def _store(self, tick):
        code = tick.get("symbol")
        symbol = next((app for app, value in SYMBOLS.items() if value == code), code)
        try:
            price = float(tick.get("quote"))
        except (TypeError, ValueError):
            return
        if not price > 0:
            return
        try:
            pip = float(tick.get("pip_size") or 0.01)
        except (TypeError, ValueError):
            pip = 0.01
        if pip >= 1:
            digits = max(0, min(8, int(pip)))
        elif pip > 0:
            digits = max(0, min(8, -int(round(math.log10(pip)))))
        else:
            digits = 2
        bid = tick.get("bid")
        ask = tick.get("ask")
        spread = None
        try:
            if bid is not None and ask is not None:
                spread = round(float(ask) - float(bid), digits)
        except (TypeError, ValueError):
            spread = None
        previous = self._previous_close(symbol)
        epoch = tick.get("epoch")
        stamp = int(epoch) * 1000 if epoch is not None else int(time.time() * 1000)
        change = price - previous if previous else None
        record = {
            "symbol": symbol,
            "price": round(price, digits),
            "bid": round(float(bid), digits) if bid is not None else None,
            "ask": round(float(ask), digits) if ask is not None else None,
            "spread": spread,
            "previousClose": round(previous, digits) if previous is not None else None,
            "change": round(change, digits) if change is not None else None,
            "changePct": round(change / previous * 100, 4) if change and previous else None,
            "timestamp": stamp,
            "receivedAt": int(time.time() * 1000),
            "ageMs": max(0, int(time.time() * 1000) - stamp),
            "marketState": "open",
            "stale": False,
            "source": "Deriv",
            "feed": FEED,
            "digits": digits,
        }
        with self.lock:
            self.ticks[symbol] = record


tape = DerivTape()
