"""PyView - a TradingView-style charting app backed by yfinance history and
Biquote MT5 spot ticks.

Run with:  python app.py   (serves on http://localhost:5000)
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
import requests
import yfinance as yf

import deriv_feed
from flask import Flask, Response, jsonify, request, stream_with_context
from urllib.parse import urlencode

try:  # yfinance ships curl_cffi; it also avoids Yahoo's 429 for plain requests
    from curl_cffi import requests as http_client
    HTTP_IMPERSONATE = "chrome"
except Exception:  # pragma: no cover - plain requests still works most days
    http_client = requests
    HTTP_IMPERSONATE = None


def http_get_json(url, params=None, timeout=7):
    if HTTP_IMPERSONATE:
        response = http_client.get(
            url, params=params, impersonate=HTTP_IMPERSONATE, timeout=timeout
        )
    else:
        response = http_client.get(url, params=params, headers=YAHOO_HEADERS, timeout=timeout)
    response.raise_for_status()
    return response.json()

app = Flask(__name__, static_folder="static", static_url_path="/static")
# The workspace endpoint accepts at most 512 KB of JSON; cap the raw body too
# so a large request is rejected before it is parsed.
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024

PROJECT_DIR = Path(__file__).resolve().parent
DATA_DIR = PROJECT_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

CONTENT_SECURITY_POLICY = (
    "default-src 'self'; base-uri 'none'; object-src 'none'; "
    "frame-ancestors 'none'; form-action 'self'; "
    "img-src 'self' data: blob:; style-src 'self'; script-src 'self'; "
    "connect-src 'self'; font-src 'self'; manifest-src 'self'"
)


@app.after_request
def add_security_headers(response):
    # The Rust edge sets these too; doing it here keeps direct `python app.py`
    # development on the same footing instead of silently serving a weaker app.
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = (
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    )
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = CONTENT_SECURITY_POLICY
    if request.path.startswith("/static/"):
        response.headers["Cache-Control"] = "public, max-age=300"
    elif request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

WORKSPACE_PATH = Path(__file__).with_name("workspace.json")
WORKSPACE_DB = DATA_DIR / "pyview.db"
_workspace_lock = threading.RLock()


def _workspace_connect():
    connection = sqlite3.connect(WORKSPACE_DB, timeout=10)
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute(
        "CREATE TABLE IF NOT EXISTS workspace ("
        "id INTEGER PRIMARY KEY CHECK (id = 1), "
        "payload TEXT NOT NULL, "
        "saved_at INTEGER NOT NULL)"
    )
    return connection


def _workspace_upsert(payload):
    """Store the workspace row, then mirror the legacy JSON file."""
    encoded = json.dumps(payload)
    saved_at = int(payload.get("savedAt") or time.time() * 1000)
    connection = _workspace_connect()
    try:
        connection.execute(
            "INSERT INTO workspace (id, payload, saved_at) VALUES (1, ?, ?) "
            "ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, "
            "saved_at = excluded.saved_at",
            (encoded, saved_at),
        )
        connection.commit()
    finally:
        connection.close()
    try:
        temporary = WORKSPACE_PATH.with_suffix(".json.tmp")
        temporary.write_text(encoded, encoding="utf-8")
        os.replace(temporary, WORKSPACE_PATH)
    except OSError:
        pass


def save_workspace(payload):
    with _workspace_lock:
        _workspace_upsert(payload)


def load_workspace():
    """SQLite is canonical; the JSON file seeds it on first run."""
    with _workspace_lock:
        row = None
        try:
            connection = _workspace_connect()
            try:
                row = connection.execute(
                    "SELECT payload FROM workspace WHERE id = 1"
                ).fetchone()
            finally:
                connection.close()
        except sqlite3.Error:
            row = None
        if row is not None:
            try:
                stored = json.loads(row[0])
                if isinstance(stored, dict):
                    return stored
            except ValueError:
                pass
        try:
            legacy = json.loads(WORKSPACE_PATH.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        if not isinstance(legacy, dict):
            return None
        try:
            _workspace_upsert(legacy)
        except sqlite3.Error:
            pass
        return legacy

PORT = int(os.environ.get("PYVIEW_DATA_PORT", "5000"))
# Loopback by default: this service has no authentication, and the Rust edge is
# the only public listener. Set PYVIEW_HOST=0.0.0.0 only for a deliberate
# data-service-only deployment.
HOST = os.environ.get("PYVIEW_HOST", "127.0.0.1")
INTRADAY_CACHE_TTL = 90
DAILY_CACHE_TTL = 600
QUOTE_CACHE_TTL = 5
OVERVIEW_CACHE_TTL = 300
SEARCH_CACHE_TTL = 600
NEWS_CACHE_TTL = 600
INTRADAY_INTERVALS = {"1m", "5m", "15m", "30m", "1h"}

SYMBOL_RE = re.compile(r"^[A-Za-z0-9.^=_\-]{1,24}$")

# UI interval -> yfinance interval + the ranges that interval supports.
INTERVALS = {
    # Seconds are built from the live tape in the browser (no vendor sells a
    # keyless 15s/30s history), so they only offer the current day.
    "15s": {"label": "15s", "yf": "1m", "ranges": ["1d"]},
    "30s": {"label": "30s", "yf": "1m", "ranges": ["1d"]},
    "1m": {"label": "1m", "yf": "1m", "ranges": ["1d", "5d"]},
    "3m": {"label": "3m", "yf": "1m", "ranges": ["1d", "5d"]},
    "5m": {"label": "5m", "yf": "5m", "ranges": ["1d", "5d", "1mo", "3mo"]},
    "15m": {"label": "15m", "yf": "15m", "ranges": ["1d", "5d", "1mo", "3mo"]},
    "30m": {"label": "30m", "yf": "30m", "ranges": ["1d", "5d", "1mo", "3mo"]},
    "45m": {"label": "45m", "yf": "15m", "ranges": ["1d", "5d", "1mo"]},
    "1h": {"label": "1h", "yf": "60m", "ranges": ["1d", "5d", "1mo", "3mo"]},
    "2h": {"label": "2h", "yf": "60m", "ranges": ["5d", "1mo", "3mo"]},
    "4h": {"label": "4h", "yf": "60m", "ranges": ["1mo", "3mo", "6mo", "1y"]},
    "6h": {"label": "6h", "yf": "60m", "ranges": ["1mo", "3mo", "6mo", "1y"]},
    "1d": {"label": "1D", "yf": "1d", "ranges": ["1d", "5d", "1mo", "3mo", "6mo", "ytd", "1y", "2y", "5y", "max"]},
    "1wk": {"label": "1W", "yf": "1wk", "ranges": ["3mo", "6mo", "ytd", "1y", "2y", "5y", "max"]},
    "1mo": {"label": "1M", "yf": "1mo", "ranges": ["1y", "2y", "5y", "max"]},
}

RANGE_LABELS = {
    "1d": "1D",
    "5d": "5D",
    "1mo": "1M",
    "3mo": "3M",
    "6mo": "6M",
    "ytd": "YTD",
    "1y": "1Y",
    "2y": "2Y",
    "5y": "5Y",
    "max": "All",
}

# Yahoo has no spot XAU/XAG symbols, so map the names traders actually use to
# the instruments Yahoo does carry (gold/silver futures, WTI, forex pairs, indices).
SYMBOL_ALIASES = {
    "US100": "^NDX", "USDZAR": "USDZAR=X", "CHFJPY": "CHFJPY=X",
    "USDPHP": "USDPHP=X", "SOYOIL": "ZL=F", "SOYBEAN": "ZS=F",
    "US2000": "^RUT", "HOGS": "HE=F", "EURGBP": "EURGBP=X",
    "SILVER": "SI=F", "PALLADIUM": "PA=F", "NQ": "NQ=F",
    "AUS200": "^AXJO", "UK100": "^FTSE", "EURCAD": "EURCAD=X",
    "AUDCHF": "AUDCHF=X", "GBPNZD": "GBPNZD=X", "RTY": "RTY=F",
    "JP225": "^N225", "BRENT": "BZ=F", "ES": "ES=F",
    "CADJPY": "CADJPY=X", "USDBRL": "USDBRL=X", "CORN": "ZC=F",
    "AUDNZD": "AUDNZD=X", "SPX": "^GSPC", "USDTRY": "USDTRY=X",
    "COFFEE": "KC=F", "VIX": "^VIX", "GBPJPY": "GBPJPY=X",
    "NZDCHF": "NZDCHF=X", "USDCHF": "USDCHF=X", "USDGHS": "USDGHS=X",
    "USDZMW": "USDZMW=X", "UKOIL": "BZ=F", "USDHKD": "USDHKD=X",
    "USDUGX": "USDUGX=X", "JKSE": "^JKSE", "USDJPY": "USDJPY=X",
    "USDSEK": "USDSEK=X", "AUDCAD": "AUDCAD=X", "HK50": "^HSI",
    "ESTX50": "^STOXX50E", "CATTLE": "LE=F", "NAS100": "^NDX",
    "HEATOIL": "HO=F", "GBPCHF": "GBPCHF=X", "USDKRW": "USDKRW=X",
    "USDCNH": "USDCNH=X", "SUGAR": "SB=F", "EURAUD": "EURAUD=X",
    "BVSP": "^BVSP", "USDMXN": "USDMXN=X", "GOLD": "GC=F",
    "FEEDER": "GF=F", "EURNZD": "EURNZD=X", "PLATINUM": "PL=F",
    "USDNOK": "USDNOK=X", "COCOA": "CC=F", "KOSPI": "^KS11",
    "EURKES": "EURKES=X", "CADCHF": "CADCHF=X", "USDSGD": "USDSGD=X",
    "GBPUSD": "GBPUSD=X", "AUDJPY": "AUDJPY=X", "FRA40": "^FCHI",
    "NZDCAD": "NZDCAD=X", "USDTZS": "USDTZS=X", "WTI": "CL=F",
    "DXY": "DX-Y.NYB", "EURCHF": "EURCHF=X", "DAX": "^GDAXI",
    "NATGAS": "NG=F", "SPX500": "^GSPC", "EURJPY": "EURJPY=X",
    "GBPKES": "GBPKES=X", "USDPLN": "USDPLN=X", "NZDUSD": "NZDUSD=X",
    "GBPAUD": "GBPAUD=X", "NZDJPY": "NZDJPY=X", "WHEAT": "ZW=F",
    "GBPCAD": "GBPCAD=X", "GER40": "^GDAXI", "SENSEX": "^BSESN",
    "XAUUSD": "GC=F", "COPPER": "HG=F", "US30": "^DJI",
    "USDTHB": "USDTHB=X", "ORANGE": "OJ=F", "AUDUSD": "AUDUSD=X",
    "IPC": "^MXX", "SOYMEAL": "ZM=F", "USDINR": "USDINR=X",
    "GASOLINE": "RB=F", "XAUUSD247": "GC=F", "US500": "^GSPC",
    "USDKES": "USDKES=X", "NIFTY": "^NSEI", "USDCAD": "USDCAD=X",
    "YM": "YM=F", "XAGUSD": "SI=F", "EURUSD": "EURUSD=X",
    "COTTON": "CT=F", "USDNGN": "USDNGN=X", "USDIDR": "USDIDR=X",
}

STATIC_INSTRUMENTS = [
    ('EURUSD', 'Euro / U.S. Dollar', 'FX', 'Currency'), ('GBPUSD', 'British Pound / U.S. Dollar', 'FX', 'Currency'),
    ('USDJPY', 'U.S. Dollar / Japanese Yen', 'FX', 'Currency'), ('AUDUSD', 'Australian Dollar / U.S. Dollar', 'FX', 'Currency'),
    ('USDCAD', 'U.S. Dollar / Canadian Dollar', 'FX', 'Currency'), ('USDCHF', 'U.S. Dollar / Swiss Franc', 'FX', 'Currency'),
    ('NZDUSD', 'New Zealand Dollar / U.S. Dollar', 'FX', 'Currency'), ('EURGBP', 'Euro / British Pound', 'FX', 'Currency'),
    ('EURJPY', 'Euro / Japanese Yen', 'FX', 'Currency'), ('EURCHF', 'Euro / Swiss Franc', 'FX', 'Currency'),
    ('EURAUD', 'Euro / Australian Dollar', 'FX', 'Currency'), ('EURCAD', 'Euro / Canadian Dollar', 'FX', 'Currency'),
    ('EURNZD', 'Euro / New Zealand Dollar', 'FX', 'Currency'), ('GBPAUD', 'British Pound / Australian Dollar', 'FX', 'Currency'),
    ('GBPCAD', 'British Pound / Canadian Dollar', 'FX', 'Currency'), ('GBPCHF', 'British Pound / Swiss Franc', 'FX', 'Currency'),
    ('GBPJPY', 'British Pound / Japanese Yen', 'FX', 'Currency'), ('GBPNZD', 'British Pound / New Zealand Dollar', 'FX', 'Currency'),
    ('AUDCAD', 'Australian Dollar / Canadian Dollar', 'FX', 'Currency'), ('AUDCHF', 'Australian Dollar / Swiss Franc', 'FX', 'Currency'),
    ('AUDJPY', 'Australian Dollar / Japanese Yen', 'FX', 'Currency'), ('AUDNZD', 'Australian Dollar / New Zealand Dollar', 'FX', 'Currency'),
    ('CADCHF', 'Canadian Dollar / Swiss Franc', 'FX', 'Currency'), ('CADJPY', 'Canadian Dollar / Japanese Yen', 'FX', 'Currency'),
    ('CHFJPY', 'Swiss Franc / Japanese Yen', 'FX', 'Currency'), ('NZDCAD', 'New Zealand Dollar / Canadian Dollar', 'FX', 'Currency'),
    ('NZDCHF', 'New Zealand Dollar / Swiss Franc', 'FX', 'Currency'), ('NZDJPY', 'New Zealand Dollar / Japanese Yen', 'FX', 'Currency'),
    ('USDKES', 'U.S. Dollar / Kenyan Shilling', 'FX', 'Currency'), ('USDNGN', 'U.S. Dollar / Nigerian Naira', 'FX', 'Currency'),
    ('USDGHS', 'U.S. Dollar / Ghanaian Cedi', 'FX', 'Currency'), ('USDZAR', 'U.S. Dollar / South African Rand', 'FX', 'Currency'),
    ('USDMXN', 'U.S. Dollar / Mexican Peso', 'FX', 'Currency'), ('USDBRL', 'U.S. Dollar / Brazilian Real', 'FX', 'Currency'),
    ('USDINR', 'U.S. Dollar / Indian Rupee', 'FX', 'Currency'), ('USDTRY', 'U.S. Dollar / Turkish Lira', 'FX', 'Currency'),
    ('USDSEK', 'U.S. Dollar / Swedish Krona', 'FX', 'Currency'), ('USDNOK', 'U.S. Dollar / Norwegian Krone', 'FX', 'Currency'),
    ('USDPLN', 'U.S. Dollar / Polish Zloty', 'FX', 'Currency'), ('USDCNH', 'U.S. Dollar / Offshore Yuan', 'FX', 'Currency'),
    ('USDSGD', 'U.S. Dollar / Singapore Dollar', 'FX', 'Currency'), ('USDHKD', 'U.S. Dollar / Hong Kong Dollar', 'FX', 'Currency'),
    ('USDTHB', 'U.S. Dollar / Thai Baht', 'FX', 'Currency'), ('USDPHP', 'U.S. Dollar / Philippine Peso', 'FX', 'Currency'),
    ('USDIDR', 'U.S. Dollar / Indonesian Rupiah', 'FX', 'Currency'), ('USDKRW', 'U.S. Dollar / Korean Won', 'FX', 'Currency'),
    ('USDTZS', 'U.S. Dollar / Tanzanian Shilling', 'FX', 'Currency'), ('USDUGX', 'U.S. Dollar / Ugandan Shilling', 'FX', 'Currency'),
    ('USDZMW', 'U.S. Dollar / Zambian Kwacha', 'FX', 'Currency'), ('EURKES', 'Euro / Kenyan Shilling', 'FX', 'Currency'),
    ('GBPKES', 'British Pound / Kenyan Shilling', 'FX', 'Currency'), ('XAUUSD', 'Gold / U.S. Dollar', 'FX', 'Commodity'),
    ('XAGUSD', 'Silver / U.S. Dollar', 'FX', 'Commodity'), ('WTI', 'WTI Crude Oil', 'NYM', 'Commodity'),
    ('BRENT', 'Brent Crude Oil', 'ICE', 'Commodity'), ('NATGAS', 'Natural Gas', 'NYM', 'Commodity'),
    ('GASOLINE', 'RBOB Gasoline', 'NYM', 'Commodity'), ('HEATOIL', 'Heating Oil', 'NYM', 'Commodity'),
    ('GOLD', 'Gold Futures', 'COMEX', 'Commodity'), ('SILVER', 'Silver Futures', 'COMEX', 'Commodity'),
    ('COPPER', 'Copper', 'COMEX', 'Commodity'), ('PLATINUM', 'Platinum', 'NYM', 'Commodity'),
    ('PALLADIUM', 'Palladium', 'NYM', 'Commodity'), ('CORN', 'Corn', 'CBOT', 'Commodity'),
    ('WHEAT', 'Wheat', 'CBOT', 'Commodity'), ('SOYBEAN', 'Soybeans', 'CBOT', 'Commodity'),
    ('SOYMEAL', 'Soybean Meal', 'CBOT', 'Commodity'), ('SOYOIL', 'Soybean Oil', 'CBOT', 'Commodity'),
    ('COFFEE', 'Coffee', 'ICE', 'Commodity'), ('SUGAR', 'Sugar', 'ICE', 'Commodity'),
    ('COCOA', 'Cocoa', 'ICE', 'Commodity'), ('COTTON', 'Cotton', 'ICE', 'Commodity'),
    ('ORANGE', 'Orange Juice', 'ICE', 'Commodity'), ('CATTLE', 'Live Cattle', 'CME', 'Commodity'),
    ('HOGS', 'Lean Hogs', 'CME', 'Commodity'), ('FEEDER', 'Feeder Cattle', 'CME', 'Commodity'),
    ('AAPL', 'Apple Inc.', 'NASDAQ', 'Equity'), ('MSFT', 'Microsoft Corporation', 'NASDAQ', 'Equity'),
    ('NVDA', 'NVIDIA Corporation', 'NASDAQ', 'Equity'), ('TSLA', 'Tesla, Inc.', 'NASDAQ', 'Equity'),
    ('AMZN', 'Amazon.com, Inc.', 'NASDAQ', 'Equity'), ('GOOGL', 'Alphabet Inc. Class A', 'NASDAQ', 'Equity'),
    ('META', 'Meta Platforms, Inc.', 'NASDAQ', 'Equity'), ('NFLX', 'Netflix, Inc.', 'NASDAQ', 'Equity'),
    ('AMD', 'Advanced Micro Devices', 'NASDAQ', 'Equity'), ('INTC', 'Intel Corporation', 'NASDAQ', 'Equity'),
    ('ORCL', 'Oracle Corporation', 'NYSE', 'Equity'), ('CRM', 'Salesforce, Inc.', 'NYSE', 'Equity'),
    ('ADBE', 'Adobe Inc.', 'NASDAQ', 'Equity'), ('UBER', 'Uber Technologies', 'NYSE', 'Equity'),
    ('PLTR', 'Palantir Technologies', 'NASDAQ', 'Equity'), ('COIN', 'Coinbase Global', 'NASDAQ', 'Equity'),
    ('JPM', 'JPMorgan Chase & Co.', 'NYSE', 'Equity'), ('BAC', 'Bank of America', 'NYSE', 'Equity'),
    ('GS', 'Goldman Sachs Group', 'NYSE', 'Equity'), ('MS', 'Morgan Stanley', 'NYSE', 'Equity'),
    ('WFC', 'Wells Fargo & Co.', 'NYSE', 'Equity'), ('C', 'Citigroup Inc.', 'NYSE', 'Equity'),
    ('XOM', 'Exxon Mobil Corporation', 'NYSE', 'Equity'), ('CVX', 'Chevron Corporation', 'NYSE', 'Equity'),
    ('KO', 'Coca-Cola Company', 'NYSE', 'Equity'), ('PEP', 'PepsiCo, Inc.', 'NASDAQ', 'Equity'),
    ('MCD', "McDonald's Corporation", 'NYSE', 'Equity'), ('NKE', 'Nike, Inc.', 'NYSE', 'Equity'),
    ('DIS', 'Walt Disney Company', 'NYSE', 'Equity'), ('BA', 'Boeing Company', 'NYSE', 'Equity'),
    ('CAT', 'Caterpillar Inc.', 'NYSE', 'Equity'), ('GE', 'GE Aerospace', 'NYSE', 'Equity'),
    ('V', 'Visa Inc.', 'NYSE', 'Equity'), ('MA', 'Mastercard Inc.', 'NYSE', 'Equity'),
    ('WMT', 'Walmart Inc.', 'NYSE', 'Equity'), ('COST', 'Costco Wholesale', 'NASDAQ', 'Equity'),
    ('SBUX', 'Starbucks Corporation', 'NASDAQ', 'Equity'), ('PFE', 'Pfizer Inc.', 'NYSE', 'Equity'),
    ('JNJ', 'Johnson & Johnson', 'NYSE', 'Equity'), ('T', 'AT&T Inc.', 'NYSE', 'Equity'),
    ('ABSA.NR', 'Absa Bank Kenya Plc', 'NSE', 'Equity'), ('ALP.NR', 'ALP Real Estate Investment Trust', 'NSE', 'Equity'),
    ('AMAC.NR', 'Africa Mega Agricorp', 'NSE', 'Equity'), ('ARM.NR', 'ARM Cement Ltd', 'NSE', 'Equity'),
    ('BAMB.NR', 'Bamburi Cement Ltd', 'NSE', 'Equity'), ('BAT.NR', 'British American Tobacco Kenya', 'NSE', 'Equity'),
    ('BKG.NR', 'BK Group Plc', 'NSE', 'Equity'), ('BOC.NR', 'BOC Kenya Ltd', 'NSE', 'Equity'),
    ('BRIT.NR', 'Britam Holdings Ltd', 'NSE', 'Equity'), ('CABL.NR', 'East African Cables', 'NSE', 'Equity'),
    ('CARB.NR', 'Carbacid Investments', 'NSE', 'Equity'), ('CGEN.NR', 'Car and General Kenya Ltd', 'NSE', 'Equity'),
    ('CIC.NR', 'CIC Insurance Group Ltd', 'NSE', 'Equity'), ('COOP.NR', 'Co-operative Bank of Kenya', 'NSE', 'Equity'),
    ('CRWN.NR', 'Crown Paints Kenya Ltd', 'NSE', 'Equity'), ('CTUM.NR', 'Centum Investment Company', 'NSE', 'Equity'),
    ('DCON.NR', 'Deacons East Africa', 'NSE', 'Equity'), ('DTK.NR', 'Diamond Trust Bank Kenya Ltd', 'NSE', 'Equity'),
    ('EABL.NR', 'East African Breweries Ltd', 'NSE', 'Equity'), ('EGAD.NR', 'Eaagads Ltd', 'NSE', 'Equity'),
    ('EQTY.NR', 'Equity Group Holdings Ltd', 'NSE', 'Equity'), ('EVRD.NR', 'Eveready East Africa Ltd', 'NSE', 'Equity'),
    ('FMLY.NR', 'Family Bank Ltd', 'NSE', 'Equity'), ('FTGH.NR', 'Flame Tree Group Holdings', 'NSE', 'Equity'),
    ('GLD.NR', 'Absa NewGold ETF', 'NSE', 'Equity'), ('HAFR.NR', 'Home Afrika Ltd', 'NSE', 'Equity'),
    ('HBE.NR', 'Homeboyz Entertainment', 'NSE', 'Equity'), ('HFCB.NR', 'HFCB Group', 'NSE', 'Equity'),
    ('IMH.NR', 'I&M Holdings Plc', 'NSE', 'Equity'), ('JUB.NR', 'Jubilee Holdings Ltd', 'NSE', 'Equity'),
    ('KAPC.NR', 'Kapchorua Tea Company Ltd', 'NSE', 'Equity'), ('KCB.NR', 'KCB Group', 'NSE', 'Equity'),
    ('KEGN.NR', 'KenGen Plc', 'NSE', 'Equity'), ('KNRE.NR', 'Kenya Re-Insurance Corporation', 'NSE', 'Equity'),
    ('KPC.NR', 'Kenya Pipeline Company', 'NSE', 'Equity'), ('KPLC.NR', 'Kenya Power & Lighting Company', 'NSE', 'Equity'),
    ('KQ.NR', 'Kenya Airways Ltd', 'NSE', 'Equity'), ('KUKZ.NR', 'Kakuzi Ltd', 'NSE', 'Equity'),
    ('KURV.NR', 'Kurwitu Ventures Ltd', 'NSE', 'Equity'), ('LAPR.NR', 'Laptrust Imara Income-REIT', 'NSE', 'Equity'),
    ('LBTY.NR', 'Liberty Kenya Holdings Ltd', 'NSE', 'Equity'), ('LIMT.NR', 'Limuru Tea Company Ltd', 'NSE', 'Equity'),
    ('LKL.NR', 'Longhorn Publishers Ltd', 'NSE', 'Equity'), ('MSC.NR', 'Mumias Sugar Company Ltd', 'NSE', 'Equity'),
    ('NBV.NR', 'Nairobi Business Ventures Ltd', 'NSE', 'Equity'), ('NCBA.NR', 'NCBA Group Plc', 'NSE', 'Equity'),
    ('NMG.NR', 'Nation Media Group', 'NSE', 'Equity'), ('NSE.NR', 'Nairobi Securities Exchange Ltd', 'NSE', 'Equity'),
    ('OCH.NR', 'Olympia Capital Holdings Ltd', 'NSE', 'Equity'), ('PORT.NR', 'East African Portland Cement', 'NSE', 'Equity'),
    ('QMRT.NR', 'Quick Mart Plc', 'NSE', 'Equity'), ('SASN.NR', 'Sasini Tea and Coffee Ltd', 'NSE', 'Equity'),
    ('SBIC.NR', 'Stanbic Holdings Ltd', 'NSE', 'Equity'), ('SCAN.NR', 'ScanGroup Ltd', 'NSE', 'Equity'),
    ('SCBK.NR', 'Standard Chartered Bank Ltd', 'NSE', 'Equity'), ('SCOM.NR', 'Safaricom Plc', 'NSE', 'Equity'),
    ('SGL.NR', 'Standard Group Ltd', 'NSE', 'Equity'), ('SKL.NR', 'Shri Krishana Overseas Ltd', 'NSE', 'Equity'),
    ('SLAM.NR', 'Sanlam Allianz Holdings', 'NSE', 'Equity'), ('SMER.NR', 'Sameer Africa Plc', 'NSE', 'Equity'),
    ('SMWF.NR', 'Satrix MSCI World Feeder ETF', 'NSE', 'Equity'), ('TCL.NR', 'TransCentury Plc', 'NSE', 'Equity'),
    ('TOTL.NR', 'Total Kenya Ltd', 'NSE', 'Equity'), ('TPSE.NR', 'TPS Eastern Africa Serena Ltd', 'NSE', 'Equity'),
    ('TRFC.NR', 'TRIFIC Green USD I-REIT', 'NSE', 'Equity'), ('UCHM.NR', 'Uchumi Supermarket Ltd', 'NSE', 'Equity'),
    ('UMME.NR', 'Umeme Ltd', 'NSE', 'Equity'), ('UNGA.NR', 'Unga Group Ltd', 'NSE', 'Equity'),
    ('WTK.NR', 'Williamson Tea Kenya Ltd', 'NSE', 'Equity'), ('XPRS.NR', 'Express Kenya Ltd', 'NSE', 'Equity'),
    ('SPY', 'SPDR S&P 500 ETF', 'NYSE', 'ETF'), ('QQQ', 'Invesco QQQ Trust', 'NASDAQ', 'ETF'),
    ('DIA', 'SPDR Dow Jones ETF', 'NYSE', 'ETF'), ('IWM', 'iShares Russell 2000 ETF', 'NYSE', 'ETF'),
    ('GLD', 'SPDR Gold Shares', 'NYSE', 'ETF'), ('SLV', 'iShares Silver Trust', 'NYSE', 'ETF'),
    ('USO', 'United States Oil Fund', 'NYSE', 'ETF'), ('TLT', 'iShares 20+ Year Treasury', 'NASDAQ', 'ETF'),
    ('EEM', 'iShares MSCI EM ETF', 'NYSE', 'ETF'), ('XLE', 'Energy Select Sector SPDR', 'NYSE', 'ETF'),
    ('XLF', 'Financial Select Sector SPDR', 'NYSE', 'ETF'), ('ARKK', 'ARK Innovation ETF', 'NYSE', 'ETF'),
    ('BTC-USD', 'Bitcoin USD', 'CCC', 'Cryptocurrency'), ('ETH-USD', 'Ethereum USD', 'CCC', 'Cryptocurrency'),
    ('SOL-USD', 'Solana USD', 'CCC', 'Cryptocurrency'), ('XRP-USD', 'XRP USD', 'CCC', 'Cryptocurrency'),
    ('BNB-USD', 'BNB USD', 'CCC', 'Cryptocurrency'), ('DOGE-USD', 'Dogecoin USD', 'CCC', 'Cryptocurrency'),
    ('ADA-USD', 'Cardano USD', 'CCC', 'Cryptocurrency'), ('AVAX-USD', 'Avalanche USD', 'CCC', 'Cryptocurrency'),
    ('LINK-USD', 'Chainlink USD', 'CCC', 'Cryptocurrency'), ('DOT-USD', 'Polkadot USD', 'CCC', 'Cryptocurrency'),
    ('LTC-USD', 'Litecoin USD', 'CCC', 'Cryptocurrency'), ('BCH-USD', 'Bitcoin Cash USD', 'CCC', 'Cryptocurrency'),
    ('XLM-USD', 'Stellar USD', 'CCC', 'Cryptocurrency'), ('TRX-USD', 'TRON USD', 'CCC', 'Cryptocurrency'),
    ('SHIB-USD', 'Shiba Inu USD', 'CCC', 'Cryptocurrency'), ('TON-USD', 'Toncoin USD', 'CCC', 'Cryptocurrency'),
    ('NEAR-USD', 'NEAR Protocol USD', 'CCC', 'Cryptocurrency'), ('ARB-USD', 'Arbitrum USD', 'CCC', 'Cryptocurrency'),
    ('OP-USD', 'Optimism USD', 'CCC', 'Cryptocurrency'), ('ATOM-USD', 'Cosmos USD', 'CCC', 'Cryptocurrency'),
    ('SPX', 'S&P 500', 'SNP', 'Index'), ('NAS100', 'Nasdaq 100', 'NASDAQ', 'Index'),
    ('US30', 'Dow Jones 30', 'DJI', 'Index'), ('US2000', 'Russell 2000', 'NYSE', 'Index'),
    ('ES', 'S&P 500 E-mini Futures', 'CME', 'Index'), ('NQ', 'Nasdaq 100 E-mini Futures', 'CME', 'Index'),
    ('YM', 'Dow E-mini Futures', 'CME', 'Index'), ('RTY', 'Russell 2000 E-mini Futures', 'CME', 'Index'),
    ('VIX', 'CBOE Volatility Index', 'CBOE', 'Index'), ('GER40', 'DAX 40', 'XETRA', 'Index'),
    ('UK100', 'FTSE 100', 'LSE', 'Index'), ('FRA40', 'France 40', 'EURONEXT', 'Index'),
    ('ESTX50', 'Euro Stoxx 50', 'EUREX', 'Index'), ('JP225', 'Nikkei 225', 'TSE', 'Index'),
    ('HK50', 'Hong Kong 50', 'HKEX', 'Index'), ('AUS200', 'Australia 200', 'ASX', 'Index'),
    ('NIFTY', 'Nifty 50', 'NSE India', 'Index'), ('SENSEX', 'BSE Sensex', 'BSE', 'Index'),
    ('KOSPI', 'KOSPI Composite', 'KRX', 'Index'), ('BVSP', 'Bovespa Index', 'B3', 'Index'),
    ('IPC', 'IPC Mexico', 'BMV', 'Index'), ('JKSE', 'Jakarta Composite', 'IDX', 'Index'),
    ('DXY', 'U.S. Dollar Index', 'ICE', 'Index'),
]

INSTRUMENT_CATEGORIES = {
    "AAPL": "Stocks", "ABSA.NR": "NSE Kenya", "ADA-USD": "Crypto",
    "ADBE": "Stocks", "ALP.NR": "NSE Kenya", "AMAC.NR": "NSE Kenya",
    "AMD": "Stocks", "AMZN": "Stocks", "ARB-USD": "Crypto",
    "ARKK": "ETFs", "ARM.NR": "NSE Kenya", "ATOM-USD": "Crypto",
    "AUDCAD": "Forex", "AUDCHF": "Forex", "AUDJPY": "Forex",
    "AUDNZD": "Forex", "AUDUSD": "Forex", "AUS200": "Indices",
    "AVAX-USD": "Crypto", "BA": "Stocks", "BAC": "Stocks",
    "BAMB.NR": "NSE Kenya", "BAT.NR": "NSE Kenya", "BCH-USD": "Crypto",
    "BKG.NR": "NSE Kenya", "BNB-USD": "Crypto", "BOC.NR": "NSE Kenya",
    "BRENT": "Commodities", "BRIT.NR": "NSE Kenya", "BTC-USD": "Crypto",
    "BVSP": "Indices", "C": "Stocks", "CABL.NR": "NSE Kenya",
    "CADCHF": "Forex", "CADJPY": "Forex", "CARB.NR": "NSE Kenya",
    "CAT": "Stocks", "CATTLE": "Commodities", "CGEN.NR": "NSE Kenya",
    "CHFJPY": "Forex", "CIC.NR": "NSE Kenya", "COCOA": "Commodities",
    "COFFEE": "Commodities", "COIN": "Stocks", "COOP.NR": "NSE Kenya",
    "COPPER": "Commodities", "CORN": "Commodities", "COST": "Stocks",
    "COTTON": "Commodities", "CRM": "Stocks", "CRWN.NR": "NSE Kenya",
    "CTUM.NR": "NSE Kenya", "CVX": "Stocks", "DCON.NR": "NSE Kenya",
    "DIA": "ETFs", "DIS": "Stocks", "DOGE-USD": "Crypto",
    "DOT-USD": "Crypto", "DTK.NR": "NSE Kenya", "DXY": "Indices",
    "EABL.NR": "NSE Kenya", "EEM": "ETFs", "EGAD.NR": "NSE Kenya",
    "EQTY.NR": "NSE Kenya", "ES": "Futures", "ESTX50": "Indices",
    "ETH-USD": "Crypto", "EURAUD": "Forex", "EURCAD": "Forex",
    "EURCHF": "Forex", "EURGBP": "Forex", "EURJPY": "Forex",
    "EURKES": "Forex", "EURNZD": "Forex", "EURUSD": "Forex",
    "EVRD.NR": "NSE Kenya", "FEEDER": "Commodities", "FMLY.NR": "NSE Kenya",
    "FRA40": "Indices", "FTGH.NR": "NSE Kenya", "GASOLINE": "Commodities",
    "GBPAUD": "Forex", "GBPCAD": "Forex", "GBPCHF": "Forex",
    "GBPJPY": "Forex", "GBPKES": "Forex", "GBPNZD": "Forex",
    "GBPUSD": "Forex", "GE": "Stocks", "GER40": "Indices",
    "GLD": "ETFs", "GLD.NR": "NSE Kenya", "GOLD": "Commodities",
    "GOOGL": "Stocks", "GS": "Stocks", "HAFR.NR": "NSE Kenya",
    "HBE.NR": "NSE Kenya", "HEATOIL": "Commodities", "HFCB.NR": "NSE Kenya",
    "HK50": "Indices", "HOGS": "Commodities", "IMH.NR": "NSE Kenya",
    "INTC": "Stocks", "IPC": "Indices", "IWM": "ETFs",
    "JKSE": "Indices", "JNJ": "Stocks", "JP225": "Indices",
    "JPM": "Stocks", "JUB.NR": "NSE Kenya", "KAPC.NR": "NSE Kenya",
    "KCB.NR": "NSE Kenya", "KEGN.NR": "NSE Kenya", "KNRE.NR": "NSE Kenya",
    "KO": "Stocks", "KOSPI": "Indices", "KPC.NR": "NSE Kenya",
    "KPLC.NR": "NSE Kenya", "KQ.NR": "NSE Kenya", "KUKZ.NR": "NSE Kenya",
    "KURV.NR": "NSE Kenya", "LAPR.NR": "NSE Kenya", "LBTY.NR": "NSE Kenya",
    "LIMT.NR": "NSE Kenya", "LINK-USD": "Crypto", "LKL.NR": "NSE Kenya",
    "LTC-USD": "Crypto", "MA": "Stocks", "MCD": "Stocks",
    "META": "Stocks", "MS": "Stocks", "MSC.NR": "NSE Kenya",
    "MSFT": "Stocks", "NAS100": "Indices", "NATGAS": "Commodities",
    "NBV.NR": "NSE Kenya", "NCBA.NR": "NSE Kenya", "NEAR-USD": "Crypto",
    "NFLX": "Stocks", "NIFTY": "Indices", "NKE": "Stocks",
    "NMG.NR": "NSE Kenya", "NQ": "Futures", "NSE.NR": "NSE Kenya",
    "NVDA": "Stocks", "NZDCAD": "Forex", "NZDCHF": "Forex",
    "NZDJPY": "Forex", "NZDUSD": "Forex", "OCH.NR": "NSE Kenya",
    "OP-USD": "Crypto", "ORANGE": "Commodities", "ORCL": "Stocks",
    "PALLADIUM": "Commodities", "PEP": "Stocks", "PFE": "Stocks",
    "PLATINUM": "Commodities", "PLTR": "Stocks", "PORT.NR": "NSE Kenya",
    "QMRT.NR": "NSE Kenya", "QQQ": "ETFs", "RTY": "Futures",
    "SASN.NR": "NSE Kenya", "SBIC.NR": "NSE Kenya", "SBUX": "Stocks",
    "SCAN.NR": "NSE Kenya", "SCBK.NR": "NSE Kenya", "SCOM.NR": "NSE Kenya",
    "SENSEX": "Indices", "SGL.NR": "NSE Kenya", "SHIB-USD": "Crypto",
    "SILVER": "Commodities", "SKL.NR": "NSE Kenya", "SLAM.NR": "NSE Kenya",
    "SLV": "ETFs", "SMER.NR": "NSE Kenya", "SMWF.NR": "NSE Kenya",
    "SOL-USD": "Crypto", "SOYBEAN": "Commodities", "SOYMEAL": "Commodities",
    "SOYOIL": "Commodities", "SPX": "Indices", "SPY": "ETFs",
    "SUGAR": "Commodities", "T": "Stocks", "TCL.NR": "NSE Kenya",
    "TLT": "ETFs", "TON-USD": "Crypto", "TOTL.NR": "NSE Kenya",
    "TPSE.NR": "NSE Kenya", "TRFC.NR": "NSE Kenya", "TRX-USD": "Crypto",
    "TSLA": "Stocks", "UBER": "Stocks", "UCHM.NR": "NSE Kenya",
    "UK100": "Indices", "UMME.NR": "NSE Kenya", "UNGA.NR": "NSE Kenya",
    "US2000": "Indices", "US30": "Indices", "USDBRL": "Forex",
    "USDCAD": "Forex", "USDCHF": "Forex", "USDCNH": "Forex",
    "USDGHS": "Forex", "USDHKD": "Forex", "USDIDR": "Forex",
    "USDINR": "Forex", "USDJPY": "Forex", "USDKES": "Forex",
    "USDKRW": "Forex", "USDMXN": "Forex", "USDNGN": "Forex",
    "USDNOK": "Forex", "USDPHP": "Forex", "USDPLN": "Forex",
    "USDSEK": "Forex", "USDSGD": "Forex", "USDTHB": "Forex",
    "USDTRY": "Forex", "USDTZS": "Forex", "USDUGX": "Forex",
    "USDZAR": "Forex", "USDZMW": "Forex", "USO": "ETFs",
    "V": "Stocks", "VIX": "Indices", "WFC": "Stocks",
    "WHEAT": "Commodities", "WMT": "Stocks", "WTI": "Commodities",
    "WTK.NR": "NSE Kenya", "XAGUSD": "Commodities", "XAUUSD": "Commodities",
    "XLE": "ETFs", "XLF": "ETFs", "XLM-USD": "Crypto",
    "XOM": "Stocks", "XPRS.NR": "NSE Kenya", "XRP-USD": "Crypto",
    "YM": "Futures",
}

# Search terms traders type that are not the Yahoo symbol itself.
SEARCH_ALIASES = {
    "btcusd": "BTC-USD",
    "btc": "BTC-USD",
    "ethusd": "ETH-USD",
    "eth": "ETH-USD",
    "gold247": "XAUUSD247",
}

POPULAR_SYMBOLS = [
    "XAUUSD",
    "EURUSD",
    "GBPUSD",
    "USDJPY",
    "USDKES",
    "BTC-USD",
    "ETH-USD",
    "SOL-USD",
    "XRP-USD",
    "SPX",
    "AAPL",
    "NVDA",
    "COFFEE",
    "CORN",
    "SCOM.NR",
    "WTI",
]

DEFAULT_SYMBOL = "XAUUSD"


def canonical_symbol(symbol: str) -> str:
    return SYMBOL_ALIASES.get(symbol.upper(), symbol.upper())

_cache: dict[tuple, tuple[float, object]] = {}
_cache_lock = threading.Lock()


def _cache_ttl(key):
    if key[0] == "search":
        return SEARCH_CACHE_TTL
    if key[0] == "quotes":
        return QUOTE_CACHE_TTL
    if key[0] == "overview":
        return OVERVIEW_CACHE_TTL
    interval = key[2] if len(key) > 2 else None
    return INTRADAY_CACHE_TTL if interval in INTRADAY_INTERVALS else DAILY_CACHE_TTL


def _cache_get(key):
    with _cache_lock:
        item = _cache.get(key)
    if item is None:
        return None
    created, value = item
    if time.time() - created > _cache_ttl(key):
        return None
    return value


def _cache_set(key, value):
    with _cache_lock:
        _cache[key] = (time.time(), value)


def _round(value, digits=6):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if number != number:  # NaN
        return None
    return round(number, digits)


def fetch_history(symbol: str, interval: str, rng: str):
    canonical = canonical_symbol(symbol)
    cached = _cache_get(("history", canonical, interval, rng))
    if cached is not None:
        return {**cached, "symbol": symbol, "cached": True}

    started = time.perf_counter()
    ticker = yf.Ticker(canonical)
    try:
        frame = ticker.history(
            period=rng,
            interval=INTERVALS[interval]["yf"],
            auto_adjust=False,
            prepost=False,
            raise_errors=True,
        )
    except Exception as exc:  # network / invalid ticker
        raise RuntimeError(str(exc) or exc.__class__.__name__) from exc

    if frame is None or frame.empty:
        raise LookupError(
            f"No data for {symbol} ({INTERVALS[interval]['label']}, {RANGE_LABELS.get(rng, rng)})."
        )

    index = frame.index
    tz = getattr(index, "tz", None)
    if tz is not None:
        utc = index.tz_convert("UTC")
        timezone_name = getattr(tz, "key", None) or str(tz)
    else:
        utc = index.tz_localize("UTC")
        timezone_name = "UTC"

    # pandas 3+ keeps the index in whatever resolution yfinance supplied
    # (often seconds), so convert from the actual datetime unit to epoch ms.
    unit = getattr(utc.dtype, "unit", "ns")
    to_ms = {"s": 1_000, "ms": 1, "us": 0.001, "ns": 0.000001}.get(unit, 0.000001)
    times = [int(ts * to_ms) for ts in utc.astype("int64")]

    def column(name):
        return frame[name].tolist() if name in frame.columns else [None] * len(frame)

    opens = [_round(v) for v in column("Open")]
    highs = [_round(v) for v in column("High")]
    lows = [_round(v) for v in column("Low")]
    closes = [_round(v) for v in column("Close")]
    volumes = [int(v) if _round(v) is not None else 0 for v in column("Volume")]

    candles = list(zip(times, opens, highs, lows, closes, volumes))
    # Drop incomplete rows where any OHLC value is missing.
    candles = [c for c in candles if None not in c[1:5]]
    if not candles:
        raise LookupError(f"No usable candles for {symbol}.")

    payload = {
        "symbol": canonical,
        "resolvedSymbol": canonical,
        "interval": interval,
        "range": rng,
        "timezone": timezone_name,
        "fetchMs": round((time.perf_counter() - started) * 1000, 1),
        "cached": False,
        "candles": candles,
    }
    _cache_set(("history", canonical, interval, rng), payload)
    return {**payload, "symbol": symbol}


INSTRUMENT_META = {
    symbol: {"name": name, "exchange": exchange, "type": kind}
    for symbol, name, exchange, kind in STATIC_INSTRUMENTS
}


def resolve_meta(symbol: str) -> dict:
    return INSTRUMENT_META.get(symbol.upper(), {})


# ---------------------------------------------------------------------------
# Live tape
#
# yfinance's daily downloader only knows yesterday's close, which is why the
# quote used to look 50 hours old on a Monday.  The chart endpoint below talks
# to Yahoo's intraday JSON feed and keeps a tiny in-memory tape warm.  Requests
# from the browser read that cache, so the network cost never lands on a frame.
# ---------------------------------------------------------------------------

YAHOO_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    ),
    "Accept": "application/json,text/plain,*/*",
}
YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"
YAHOO_SPARK = "https://query1.finance.yahoo.com/v8/finance/spark"
LIVE_INTERVAL = {
    "1m": "1m",
    "5m": "5m",
    "15m": "15m",
    "30m": "30m",
    "1h": "1h",
    "1d": "1h",
    "1wk": "1d",
    "1mo": "1d",
}
LIVE_TTL = 1.4
LIVE_IDLE = 90.0


class LiveTape:
    """Background Yahoo chart poller shared by every browser tab."""

    def __init__(self):
        self.lock = threading.Lock()
        self.subscriptions: dict[tuple[str, str], float] = {}
        self.cache: dict[tuple[str, str], dict] = {}
        self.thread = None

    def key_for(self, symbol: str, interval: str):
        canonical = canonical_symbol(symbol)
        live_interval = LIVE_INTERVAL.get(interval, "15m")
        return (canonical, live_interval)

    def subscribe(self, symbol: str, interval: str):
        key = self.key_for(symbol, interval)
        with self.lock:
            self.subscriptions[key] = time.time()
        self.start()
        return key

    def start(self):
        if self.thread and self.thread.is_alive():
            return
        with self.lock:
            if self.thread and self.thread.is_alive():
                return
            self.thread = threading.Thread(target=self._loop, daemon=True)
            self.thread.start()

    def _loop(self):
        while True:
            now = time.time()
            with self.lock:
                keys = list(self.subscriptions.items())
                for key, seen in keys:
                    if now - seen > LIVE_IDLE:
                        self.subscriptions.pop(key, None)
                        self.cache.pop(key, None)
            for key, _seen in keys:
                with self.lock:
                    item = self.cache.get(key)
                    if item and now - item["fetchedAt"] < LIVE_TTL:
                        continue
                self.refresh(key)
            time.sleep(0.5)

    def refresh(self, key):
        canonical, live_interval = key
        started = time.perf_counter()
        try:
            payload_json = http_get_json(
                YAHOO_CHART.format(symbol=canonical),
                params={
                    "interval": live_interval,
                    "range": "1d",
                    "includePrePost": "false",
                    "events": "div,splits",
                },
                timeout=6,
            )
            result = (payload_json.get("chart") or {}).get("result") or []
            if not result:
                raise RuntimeError("Yahoo returned no chart result")
            payload = result[0]
            meta = payload.get("meta") or {}
            stamps = payload.get("timestamp") or []
            quote = ((payload.get("indicators") or {}).get("quote") or [{}])[0]
            opens = quote.get("open") or []
            highs = quote.get("high") or []
            lows = quote.get("low") or []
            closes = quote.get("close") or []
            volumes = quote.get("volume") or []
            bars = []
            for index, stamp in enumerate(stamps):
                close = closes[index] if index < len(closes) else None
                if close is None:
                    continue
                open_ = opens[index] if index < len(opens) else close
                high = highs[index] if index < len(highs) else close
                low = lows[index] if index < len(lows) else close
                volume = volumes[index] if index < len(volumes) else 0
                row = [
                    int(stamp) * 1000,
                    _round(open_) if _round(open_) is not None else _round(close),
                    _round(high) if _round(high) is not None else _round(close),
                    _round(low) if _round(low) is not None else _round(close),
                    _round(close),
                    int(volume or 0),
                ]
                if None not in row[1:5]:
                    bars.append(row)
            price = meta.get("regularMarketPrice")
            if price is None and bars:
                price = bars[-1][4]
            previous = meta.get("chartPreviousClose") or meta.get("previousClose")
            stamp = meta.get("regularMarketTime")
            if stamp is None and bars:
                stamp = bars[-1][0] / 1000
            with self.lock:
                self.cache[key] = {
                    "fetchedAt": time.time(),
                    "fetchMs": round((time.perf_counter() - started) * 1000, 1),
                    "price": _round(price),
                    "previousClose": _round(previous),
                    "marketTime": int(stamp) * 1000 if stamp else None,
                    "bars": bars[-400:],
                    "exchange": meta.get("fullExchangeName") or meta.get("exchangeName"),
                    "timezone": meta.get("exchangeTimezoneName"),
                }
        except Exception as exc:
            with self.lock:
                previous = self.cache.get(key) or {}
                if previous:
                    previous["error"] = str(exc)
                    previous["stale"] = True

    def snapshot(self, symbol: str, interval: str):
        key = self.subscribe(symbol, interval)
        with self.lock:
            item = self.cache.get(key)
        if item is None:
            self.refresh(key)
            with self.lock:
                item = self.cache.get(key)
        if item is None:
            return None
        age = max(0.0, time.time() - item["fetchedAt"])
        price = item.get("price")
        previous = item.get("previousClose")
        change = price - previous if price is not None and previous else None
        return {
            **item,
            "symbol": symbol,
            "resolvedSymbol": key[0],
            "interval": interval,
            "liveInterval": key[1],
            "change": _round(change),
            "changePct": _round((change / previous * 100) if change is not None and previous else None),
            "ageMs": int(age * 1000),
            "feed": "Yahoo Finance",
            "delayed": True,
        }


live_tape = LiveTape()


# ---------------------------------------------------------------------------
# Spot tape
#
# Yahoo only carries gold/silver futures, so XAUUSD used to inherit the COMEX
# basis. Biquote publishes keyless MT5 spot ticks (XAUUSD, XAGUSD and the major
# FX pairs) with bid/ask and day-change data. A single background poller keeps
# those ticks warm; the browser receives them over SSE rather than polling.
# ---------------------------------------------------------------------------

BIQUOTE_API = "https://biquote.io"
BIQUOTE_LATEST = f"{BIQUOTE_API}/api/latest"
SPOT_SYMBOLS = {
    "XAUUSD": "XAUUSD",
    "XAGUSD": "XAGUSD",
    "EURUSD": "EURUSD",
    "GBPUSD": "GBPUSD",
    "USDJPY": "USDJPY",
    "AUDUSD": "AUDUSD",
    "NZDUSD": "NZDUSD",
    "USDCAD": "USDCAD",
    "USDCHF": "USDCHF",
    "EURJPY": "EURJPY",
    "GBPJPY": "GBPJPY",
    # Biquote quotes crypto through the same MT5 tape, so BTC/ETH stream on
    # the weekend too while Yahoo's history stays the chart backbone.
    "BTC-USD": "BTCUSD",
    "ETH-USD": "ETHUSD",
    "SOL-USD": "SOLUSD",
    "XRP-USD": "XRPUSD",
    "ADA-USD": "ADAUSDT",
    "DOGE-USD": "DOGEUSDT",
    "LTC-USD": "LTCUSDT",
    "BCH-USD": "BCHUSD",
    "LINK-USD": "LINKUSD",
    "DOT-USD": "DOTUSDT",
    "AVAX-USD": "AVAXUSDT",
    "XLM-USD": "XLMUSDT",
    "TRX-USD": "TRXUSDT",
    "SHIB-USD": "SHIBUSDT",
    "ATOM-USD": "ATOMUSD",
    "AUDCAD": "AUDCAD",
    "AUDCHF": "AUDCHF",
    "AUDJPY": "AUDJPY",
    "AUDNZD": "AUDNZD",
    "CADCHF": "CADCHF",
    "CADJPY": "CADJPY",
    "CHFJPY": "CHFJPY",
    "EURAUD": "EURAUD",
    "EURCAD": "EURCAD",
    "EURCHF": "EURCHF",
    "EURGBP": "EURGBP",
    "EURNZD": "EURNZD",
    "GBPAUD": "GBPAUD",
    "GBPCAD": "GBPCAD",
    "GBPCHF": "GBPCHF",
    "GBPNZD": "GBPNZD",
    "NZDCAD": "NZDCAD",
    "NZDCHF": "NZDCHF",
    "NZDJPY": "NZDJPY",
    "USDSGD": "USDSGD",
    "USDZAR": "USDZAR",
    "USDMXN": "USDMXN",
    "NGAS": "NGAS",
    "UKOIL": "UKOIL",
    "COPPER": "COPPERUSDT",
    "GER40": "GER40",
    "UK100": "UK100",
    "JP225": "JP225",
    "AUS200": "AUS200",
    "HK50": "HK50",
    "FRA40": "FRA40",
    "ESTX50": "ESTX50",
    "US2000": "US2000",
    "VIX": "VIX",
}
SPOT_POLL = 0.1
SPOT_IDLE = 20.0
BIQUOTE_INTERVALS = {
    "1m": "1m",
    "5m": "5m",
    "15m": "15m",
    "30m": "30m",
    "1h": "1h",
}
BIQUOTE_LIMITS = {"1m": 300, "5m": 288, "15m": 192, "30m": 192, "1h": 168}
_spot_bars_cache: dict[tuple, tuple[float, list]] = {}
_spot_bars_lock = threading.Lock()


def _iso_ms(value):
    if not value:
        return None
    try:
        moment = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return int(moment.timestamp() * 1000)


def _normalise_biquote(symbol, item):
    if not isinstance(item, dict):
        return None
    try:
        bid = float(item.get("bid"))
        ask = float(item.get("ask"))
        price = float(item.get("mid"))
    except (TypeError, ValueError):
        return None
    if not (price > 0 and bid > 0 and ask > 0):
        return None
    try:
        pct = float(item.get("dayDiffPercent"))
    except (TypeError, ValueError):
        pct = None
    previous = None
    if pct is not None and pct > -100:
        previous = price / (1 + pct / 100)
    stamp = _iso_ms(item.get("timestamp") or item.get("lastQuoteAt"))
    age_seconds = item.get("quoteAgeSeconds")
    if age_seconds is None and stamp:
        age_seconds = max(0, int(time.time() - stamp / 1000))
    age_ms = int(float(age_seconds) * 1000) if age_seconds is not None else None
    market_state = str(item.get("marketState") or "").lower() or None
    stale = bool(item.get("stale")) or market_state == "closed" or (age_ms or 0) > 90_000
    return {
        "symbol": symbol,
        "price": _round(price),
        "bid": _round(bid),
        "ask": _round(ask),
        "spread": _round(ask - bid),
        "previousClose": _round(previous),
        "change": _round(price - previous) if previous else None,
        "changePct": _round(pct, 4) if pct is not None else None,
        "timestamp": stamp,
        "receivedAt": int(time.time() * 1000),
        "ageMs": age_ms,
        "marketState": market_state,
        "stale": stale,
        "source": item.get("source") or "MetaTrader 5",
        "feed": "Biquote · MT5 spot",
    }


def fetch_biquote_bars(symbol, interval, limit, max_age=1.0):
    """Recent true-spot OHLC from Biquote, oldest first."""
    biquote_interval = BIQUOTE_INTERVALS.get(interval)
    if symbol not in SPOT_SYMBOLS or not biquote_interval:
        return []
    key = (symbol, biquote_interval, limit)
    with _spot_bars_lock:
        cached = _spot_bars_cache.get(key)
    if cached and time.time() - cached[0] <= max_age:
        return list(cached[1])
    url = f"{BIQUOTE_API}/api/{SPOT_SYMBOLS[symbol]}/ohlc"
    try:
        payload = http_get_json(
            url,
            params={"interval": biquote_interval, "limit": max(1, min(1000, limit))},
            timeout=5,
        )
    except Exception:
        return list(cached[1]) if cached else []
    raw = payload.get("bars") if isinstance(payload, dict) else None
    bars = []
    for item in reversed(raw or []):
        stamp = _iso_ms(item.get("openTime"))
        if stamp is None:
            continue
        try:
            bars.append(
                [
                    stamp,
                    _round(item.get("open")),
                    _round(item.get("high")),
                    _round(item.get("low")),
                    _round(item.get("close")),
                    int(item.get("tickVolume") or item.get("volume") or 0),
                ]
            )
        except (TypeError, ValueError):
            continue
    bars = [row for row in bars if None not in row[1:5]]
    if bars:
        with _spot_bars_lock:
            _spot_bars_cache[key] = (time.time(), bars)
    return bars


def fetch_biquote_history(symbol, interval, rng):
    """Intraday candles from the spot feed alone: one continuous series.

    No Yahoo history and no basis shift, so every candle and the live tick come
    from the same tape. The feed retains a short window per timeframe (about 5h
    of 1m, 1d of 5m, 2d of 15m, 4d of 30m, 7d of 1h), so a longer range shows
    everything the feed holds rather than switching to another source.
    """
    if symbol not in SPOT_SYMBOLS or interval not in BIQUOTE_INTERVALS:
        return None
    started = time.perf_counter()
    bars = fetch_biquote_bars(symbol, interval, 1000, max_age=3.0)
    if not bars:
        return None
    tick = spot_tape.peek(symbol)
    if tick and not tick.get("stale") and bars[-1][4] != tick["price"]:
        # Copy the row: the bar cache is shared, the finishing close is not.
        last = list(bars[-1])
        price = tick["price"]
        last[4] = price
        last[2] = max(last[2], price)
        last[3] = min(last[3], price)
        bars[-1] = last
    payload = {
        "symbol": symbol,
        "resolvedSymbol": canonical_symbol(symbol),
        "interval": interval,
        "range": rng,
        "timezone": "UTC",
        "fetchMs": round((time.perf_counter() - started) * 1000, 1),
        "cached": False,
        "candles": bars,
        "basis": 0,
        "feed": tick["feed"] if tick else "Biquote · MT5 spot",
        "delayed": bool(tick["stale"]) if tick else False,
        "source": "biquote",
    }
    if tick:
        payload["spot"] = _spot_meta(tick)
    return payload


def _average(values):
    values = [value for value in values if value is not None]
    return sum(values) / len(values) if values else None


def merge_spot_bars(raw, spot_bars, tick, reference_price=None):
    """Splice true-spot recent bars into Yahoo history without a seam.

    Yahoo bars outside the recent Biquote window are shifted by the average
    overlap offset. Overlapping bars are replaced by the real spot bars, and
    the current bar finishes on the streamed tick. If the two windows do not
    overlap, the live futures quote is the fallback anchor.
    """
    raw = list(raw or [])
    spot_bars = sorted(spot_bars or [], key=lambda row: row[0])
    if not raw and not spot_bars:
        return []
    by_time = {row[0]: row for row in spot_bars}
    offsets = []
    for row in raw[-80:]:
        match = by_time.get(row[0])
        if match:
            offsets.append(match[4] - row[4])
    offset = _average(offsets)
    if offset is None:
        reference = reference_price if reference_price is not None else (raw[-1][4] if raw else tick["price"])
        offset = tick["price"] - reference

    merged = []
    spot_start = spot_bars[0][0] if spot_bars else None
    for row in raw:
        match = by_time.get(row[0])
        if match:
            merged.append(match)
        elif spot_start is not None and row[0] >= spot_start:
            # Yahoo sometimes emits irregular intraday bars (e.g. 23:06:48 on
            # a 15m series). The Biquote section is the authoritative grid, so
            # drop any non-aligned Yahoo bar that falls inside it.
            continue
        else:
            merged.append(
                [
                    row[0],
                    _round(row[1] + offset),
                    _round(row[2] + offset),
                    _round(row[3] + offset),
                    _round(row[4] + offset),
                    row[5],
                ]
            )
    merged.extend(spot_bars)

    by_time = {}
    for row in merged:
        by_time[row[0]] = row
    merged = [by_time[stamp] for stamp in sorted(by_time)]
    if merged:
        last = merged[-1]
        last[4] = tick["price"]
        last[2] = max(last[2], tick["price"])
        last[3] = min(last[3], tick["price"])
    return merged


def fetch_biquote_ticks(symbols):
    """Return normalised Biquote ticks for the requested app symbols."""
    wanted = list(dict.fromkeys(symbol for symbol in symbols if symbol in SPOT_SYMBOLS))
    if not wanted:
        return {}
    query = urlencode([("symbols", SPOT_SYMBOLS[symbol]) for symbol in wanted])
    try:
        payload = http_get_json(f"{BIQUOTE_LATEST}?{query}", timeout=5)
    except Exception:
        return {}
    if not isinstance(payload, dict):
        return {}
    out = {}
    for symbol in wanted:
        tick = _normalise_biquote(symbol, payload.get(SPOT_SYMBOLS[symbol]))
        if tick:
            out[symbol] = tick
    return out


# ---------------------------------------------------------------------------
# 24/7 gold
#
# ThinkMarkets quotes gold around the clock as XAUUSD247, but its prices are
# only reachable through a trading account (the public site blocks bots), so
# the symbol is priced here from a keyless continuous XAU/USD spot feed that
# keeps updating while the interbank market is shut. History stays on Yahoo;
# the live tick is spliced onto it like any other spot instrument.
# ---------------------------------------------------------------------------

GOLD247_SYMBOL = "XAUUSD247"
GOLD247_SYMBOLS = {GOLD247_SYMBOL}
XAU_SPOT_API = "https://xaus.com/api/v1/spot"
XAU_HISTORY_API = "https://xaus.com/api/v1/history"
GOLD247_POLL = 10.0
GOLD247_SPREAD = 0.30
_gold247_lock = threading.Lock()
_gold247_cache: tuple[float, dict] | None = None
_gold247_prev_lock = threading.Lock()
_gold247_prev_thread: threading.Thread | None = None


def is_spot_symbol(symbol):
    return symbol in SPOT_SYMBOLS or symbol in GOLD247_SYMBOLS


def _load_gold247_previous_close():
    try:
        payload = http_get_json(XAU_HISTORY_API, timeout=12)
    except Exception:
        return
    points = payload.get("points") if isinstance(payload, dict) else None
    closes = []
    for point in points or []:
        if not isinstance(point, dict):
            continue
        value = _round(point.get("c"))
        if value:
            closes.append(value)
    if closes:
        _cache_set(("gold247-prev",), closes[-1])


def _gold247_previous_close():
    """Last completed daily close, fetched once in the background.

    The history endpoint takes a few seconds, so the first tick must not wait on
    it: the price streams as soon as it is known and the day change fills in on
    the next refresh.
    """
    global _gold247_prev_thread
    cached = _cache_get(("gold247-prev",))
    if cached is not None:
        return cached
    with _gold247_prev_lock:
        if _gold247_prev_thread is None or not _gold247_prev_thread.is_alive():
            _gold247_prev_thread = threading.Thread(
                target=_load_gold247_previous_close, daemon=True
            )
            _gold247_prev_thread.start()
    return None


def fetch_gold247_ticks(symbols):
    """Normalised 24/7 XAU/USD ticks shaped like the Biquote ones."""
    global _gold247_cache
    wanted = list(dict.fromkeys(symbol for symbol in symbols if symbol in GOLD247_SYMBOLS))
    if not wanted:
        return {}
    with _gold247_lock:
        cached = _gold247_cache
    if cached and time.time() - cached[0] <= GOLD247_POLL:
        tick = cached[1]
    else:
        try:
            payload = http_get_json(XAU_SPOT_API, params={"compact": "1"}, timeout=6)
        except Exception:
            return {symbol: dict(cached[1]) for symbol in wanted} if cached else {}
        price = _round(payload.get("spot_usd_oz"))
        if not price:
            return {symbol: dict(cached[1]) for symbol in wanted} if cached else {}
        stamp = _iso_ms(payload.get("price_as_of") or payload.get("updated_at"))
        previous = _gold247_previous_close()
        state = payload.get("data_state") or {}
        stale = bool(payload.get("stale")) or str(state.get("status") or "").lower() not in ("", "fresh")
        half = GOLD247_SPREAD / 2
        bid = _round(price - half)
        ask = _round(price + half)
        tick = {
            "symbol": GOLD247_SYMBOL,
            "price": price,
            "bid": bid,
            "ask": ask,
            "spread": _round(GOLD247_SPREAD),
            "previousClose": previous,
            "change": _round(price - previous) if previous else None,
            "changePct": _round((price / previous - 1) * 100, 4) if previous else None,
            "timestamp": stamp,
            "receivedAt": int(time.time() * 1000),
            "ageMs": int(float((state.get("age_seconds") or 0)) * 1000) if state else None,
            "marketState": "open",
            "stale": stale,
            "source": "xaus.com",
            "feed": "24/7 gold spot",
        }
        with _gold247_lock:
            _gold247_cache = (time.time(), tick)
    return {symbol: dict(tick) for symbol in wanted}


def fetch_spot_ticks(symbols):
    """Every spot tick the app can stream: Biquote MT5 plus 24/7 gold."""
    ticks = fetch_biquote_ticks(symbols)
    ticks.update(fetch_gold247_ticks(symbols))
    return ticks


class SpotTape:
    """Shared background spot ticker fed by Biquote's MT5 quote API."""

    def __init__(self):
        self.lock = threading.Lock()
        self.subscriptions: dict[str, float] = {}
        self.ticks: dict[str, dict] = {}
        self.thread = None

    def subscribe(self, symbol):
        symbol = str(symbol or "").upper()
        if not is_spot_symbol(symbol):
            return False
        with self.lock:
            self.subscriptions[symbol] = time.time()
        self.start()
        return True

    def start(self):
        with self.lock:
            if self.thread and self.thread.is_alive():
                return
            self.thread = threading.Thread(target=self._loop, daemon=True)
            self.thread.start()

    def _loop(self):
        while True:
            now = time.time()
            with self.lock:
                for symbol, seen in list(self.subscriptions.items()):
                    if now - seen > SPOT_IDLE:
                        self.subscriptions.pop(symbol, None)
                        self.ticks.pop(symbol, None)
                active = list(self.subscriptions)
            if not active:
                time.sleep(1.0)
                continue
            self.refresh(active)
            time.sleep(SPOT_POLL)

    def refresh(self, symbols):
        ticks = fetch_spot_ticks(symbols)
        if not ticks:
            return
        with self.lock:
            for symbol, tick in ticks.items():
                if symbol in self.subscriptions:
                    self.ticks[symbol] = tick

    def peek(self, symbol):
        symbol = str(symbol or "").upper()
        with self.lock:
            tick = self.ticks.get(symbol)
        return dict(tick) if tick else None

    def snapshot(self, symbol):
        symbol = str(symbol or "").upper()
        if not self.subscribe(symbol):
            return None
        tick = self.peek(symbol)
        if tick is None:
            self.refresh([symbol])
            tick = self.peek(symbol)
        return tick


spot_tape = SpotTape()


def _spot_meta(tick):
    return {
        key: tick.get(key)
        for key in (
            "price",
            "bid",
            "ask",
            "spread",
            "previousClose",
            "timestamp",
            "receivedAt",
            "ageMs",
            "marketState",
            "stale",
            "source",
            "feed",
        )
    }


def align_history_to_spot(payload, tick, reference_price=None):
    """Put Yahoo history on the spot basis and splice in true spot bars."""
    candles = payload.get("candles") or []
    if not candles:
        return payload
    interval = payload.get("interval")
    symbol = payload.get("symbol")
    limit = BIQUOTE_LIMITS.get(interval)
    spot_bars = fetch_biquote_bars(symbol, interval, limit, max_age=2.0) if limit else []
    merged = merge_spot_bars(candles, spot_bars, tick, reference_price)
    if not merged:
        return payload
    anchor = reference_price if reference_price is not None else candles[-1][4]
    basis = float(tick["price"]) - float(anchor)
    return {
        **payload,
        "candles": merged,
        "basis": _round(basis),
        "spotSymbol": symbol,
        "feed": tick["feed"],
        "delayed": bool(tick["stale"]),
        "spot": _spot_meta(tick),
    }


def spot_live_payload(base, tick, interval=None):
    """Merge a spot tick and true-spot bars into the live payload."""
    price = tick["price"]
    raw = (base or {}).get("bars") or []
    interval = (base or {}).get("interval") or interval or "15m"
    live_interval = (base or {}).get("liveInterval") or LIVE_INTERVAL.get(interval) or interval
    spot_bars = []
    if interval in BIQUOTE_INTERVALS and live_interval == interval:
        spot_bars = fetch_biquote_bars(tick["symbol"], interval, 24, max_age=0.25)
    reference = (base or {}).get("price")
    bars = merge_spot_bars(raw, spot_bars, tick, reference)
    last_close = float(reference) if reference is not None else (float(raw[-1][4]) if raw else price)
    basis = price - last_close
    previous = tick.get("previousClose")
    if previous is None and base and base.get("previousClose") is not None:
        previous = base["previousClose"] + basis
    change = price - previous if previous else None
    return {
        **(base or {}),
        "symbol": (base or {}).get("symbol") or tick["symbol"],
        "resolvedSymbol": (base or {}).get("resolvedSymbol") or tick["symbol"],
        "spotSymbol": tick["symbol"],
        "interval": (base or {}).get("interval") or interval,
        "liveInterval": live_interval or interval,
        "price": price,
        "previousClose": _round(previous),
        "change": _round(change),
        "changePct": _round((change / previous * 100) if previous else None),
        "marketTime": tick.get("timestamp"),
        "bars": bars,
        "basis": _round(basis),
        "ageMs": tick.get("ageMs"),
        "feed": tick["feed"],
        "delayed": bool(tick["stale"]),
        "marketState": tick.get("marketState"),
        "stale": bool(tick["stale"]),
        "spot": _spot_meta(tick),
    }


def align_overview_to_spot(payload, tick):
    last = payload.get("last")
    if last is None:
        return payload
    basis = tick["price"] - float(last)
    previous = payload.get("previousClose")
    adjusted_last = tick["price"]
    adjusted_previous = (previous + basis) if previous is not None else None
    change = adjusted_last - adjusted_previous if adjusted_previous is not None else None
    return {
        **payload,
        "last": _round(adjusted_last),
        "previousClose": _round(adjusted_previous),
        "change": _round(change),
        "changePct": _round((change / adjusted_previous * 100) if adjusted_previous else None),
        "high52": _round(payload["high52"] + basis) if payload.get("high52") is not None else None,
        "low52": _round(payload["low52"] + basis) if payload.get("low52") is not None else None,
        "basis": _round(basis),
        "feed": tick["feed"],
        "delayed": bool(tick["stale"]),
        "spot": _spot_meta(tick),
    }


# ---------------------------------------------------------------------------
# Factory: ForexFactory calendar + dotted world globe
#
# The globe feed started life in Desktop/mt5/factory.py.  This keeps its
# calendar source and Natural Earth dot cloud, but renders it in the browser
# behind an on-demand Factory button instead of a tkinter window.
# ---------------------------------------------------------------------------

FF_THIS = "https://nfs.faireconomy.media/ff_calendar_thisweek.json"
FF_NEXT = "https://nfs.faireconomy.media/ff_calendar_nextweek.json"
NEWS_PATH = DATA_DIR / "factory_news.json"
GLOBE_PATH = PROJECT_DIR / "static" / "data" / "globe.bin"
GLOBE_META_PATH = PROJECT_DIR / "static" / "data" / "globe.json"
CCY_LIST = ["USD", "CAD", "EUR", "GBP", "CHF", "JPY", "CNY", "AUD", "NZD"]
CCY_CENTRES = {
    "USD": (39.8, -98.6, "United States"),
    "CAD": (56.0, -106.0, "Canada"),
    "EUR": (48.5, 10.0, "Eurozone"),
    "GBP": (54.0, -2.0, "United Kingdom"),
    "CHF": (46.8, 8.2, "Switzerland"),
    "JPY": (36.2, 138.3, "Japan"),
    "CNY": (35.0, 104.0, "China"),
    "AUD": (-25.0, 134.0, "Australia"),
    "NZD": (-41.0, 173.0, "New Zealand"),
}
_news_lock = threading.Lock()
_news_refreshing = False


def _parse_news_time(value: str):
    if not value:
        return None
    text = str(value).strip().replace("Z", "+00:00")
    try:
        moment = datetime.fromisoformat(text)
    except ValueError:
        try:
            moment = datetime.strptime(text[:10], "%Y-%m-%d")
        except ValueError:
            return None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return moment.astimezone(timezone.utc)


def _news_snapshot():
    """Last successful payload from disk. A cold start must never wait on the web."""
    try:
        data = json.loads(NEWS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    payload = data.get("payload") if isinstance(data, dict) else None
    if not isinstance(payload, dict) or not payload.get("events"):
        return None
    now_ms = int(time.time() * 1000)
    events = []
    for event in payload["events"]:
        stamp = event.get("timestamp")
        if not isinstance(stamp, (int, float)):
            continue
        minutes = int((stamp - now_ms) // 60000)
        if minutes < -180 or minutes > 8 * 24 * 60:
            continue
        events.append({**event, "minutesUntil": minutes})
    if not events:
        return None
    return {
        **payload,
        "events": events,
        "count": len(events),
        "source": "ForexFactory (snapshot)",
        "generatedAt": now_ms,
    }


def _refresh_factory_news_async():
    """Scrape in the background while the browser already has something to draw."""
    global _news_refreshing
    with _news_lock:
        if _news_refreshing:
            return
        _news_refreshing = True

    def run():
        global _news_refreshing
        try:
            _build_factory_news(force=True)
        except Exception:
            pass
        finally:
            with _news_lock:
                _news_refreshing = False

    threading.Thread(target=run, daemon=True).start()


def fetch_factory_news():
    cached = _cache_get(("factory-news",))
    if cached is not None:
        return cached
    snapshot = _news_snapshot()
    if snapshot is not None:
        _cache_set(("factory-news",), snapshot)
        _refresh_factory_news_async()
        return snapshot
    if _news_refreshing:
        # First run with no snapshot yet: answer now, the browser polls again within a minute.
        return {
            "events": [],
            "source": "ForexFactory (loading)",
            "generatedAt": int(time.time() * 1000),
            "count": 0,
        }
    _refresh_factory_news_async()
    return _news_snapshot() or {
        "events": [],
        "source": "ForexFactory (loading)",
        "generatedAt": int(time.time() * 1000),
        "count": 0,
    }


def _build_factory_news(force=False):
    if not force:
        cached = _cache_get(("factory-news",))
        if cached is not None:
            return cached

    with _news_lock:
        if not force:
            cached = _cache_get(("factory-news",))
            if cached is not None:
                return cached
        raw_events: list[dict] = []
        source = ""
        for label, url in (("thisweek", FF_THIS), ("nextweek", FF_NEXT)):
            try:
                response = requests.get(url, headers=YAHOO_HEADERS, timeout=8)
                response.raise_for_status()
                payload = response.json()
                if isinstance(payload, dict):
                    payload = payload.get("events") or []
                if isinstance(payload, list):
                    raw_events.extend(payload)
                    source = source or f"ForexFactory ({label})"
            except Exception:
                continue

        if raw_events:
            try:
                NEWS_PATH.write_text(json.dumps({"events": raw_events}), encoding="utf-8")
            except OSError:
                pass
        elif NEWS_PATH.exists():
            try:
                raw_events = json.loads(NEWS_PATH.read_text(encoding="utf-8")).get("events") or []
                source = "ForexFactory (cached)"
            except (OSError, ValueError):
                raw_events = []

        now = datetime.now(timezone.utc)
        events = []
        seen = set()
        for item in raw_events:
            if not isinstance(item, dict):
                continue
            moment = _parse_news_time(item.get("date") or item.get("dt") or "")
            if moment is None or moment < now - timedelta(hours=3) or moment > now + timedelta(days=8):
                continue
            currency = str(item.get("currency") or item.get("country") or "").upper()
            title = str(item.get("title") or "").strip()
            impact = str(item.get("impact") or "").strip()
            unique = (moment.isoformat(), currency, title)
            if unique in seen:
                continue
            seen.add(unique)
            lat, lon, country = CCY_CENTRES.get(currency, (None, None, currency))
            events.append(
                {
                    "dt": moment.isoformat(),
                    "timestamp": int(moment.timestamp() * 1000),
                    "currency": currency,
                    "country": country,
                    "lat": lat,
                    "lon": lon,
                    "impact": impact,
                    "title": title,
                    "forecast": str(item.get("forecast") or ""),
                    "previous": str(item.get("previous") or ""),
                    "minutesUntil": int((moment - now).total_seconds() // 60),
                }
            )
        events.sort(key=lambda entry: entry["timestamp"])
        payload = {
            "events": events,
            "source": source or "ForexFactory (unavailable)",
            "generatedAt": int(time.time() * 1000),
            "count": len(events),
        }
        try:
            NEWS_PATH.write_text(
                json.dumps({"events": raw_events, "payload": payload}), encoding="utf-8"
            )
        except OSError:
            pass
        _cache_set(("factory-news",), payload)
        return payload


def ensure_globe_data():
    """Convert factory.py's Natural Earth dot cache into a tiny binary blob."""
    if GLOBE_PATH.exists() and GLOBE_META_PATH.exists():
        return True
    source = Path.home() / ".cache" / "forex_globe_maps" / "dots_0.63_50m.npz"
    if not source.exists():
        return False
    try:
        import numpy as np

        archive = np.load(source, allow_pickle=True)
        latitudes = archive["lat"]
        longitudes = archive["lon"]
        currencies = archive["ccy"]
        GLOBE_PATH.parent.mkdir(parents=True, exist_ok=True)
        body = bytearray()
        for lat, lon, ccy in zip(latitudes, longitudes, currencies):
            body += np.array([lat, lon], dtype="<f4").tobytes()
            body += int(ccy).to_bytes(1, "little", signed=True)
        GLOBE_PATH.write_bytes(bytes(body))
        GLOBE_META_PATH.write_text(
            json.dumps(
                {
                    "count": len(latitudes),
                    "stride": 9,
                    "currencies": CCY_LIST,
                    "source": "Natural Earth 50m land",
                }
            ),
            encoding="utf-8",
        )
        return True
    except Exception:
        return False


def fetch_spark_quotes(canonicals: list[str]):
    """One small batched request for fresh watchlist prices."""
    if not canonicals:
        return {}
    try:
        payload = http_get_json(
            YAHOO_SPARK,
            params={
                "symbols": ",".join(canonicals),
                "range": "1d",
                "interval": "5m",
                "includePrePost": "false",
            },
            timeout=7,
        )
    except Exception:
        return {}
    out = {}
    for canonical in canonicals:
        item = payload.get(canonical)
        if not isinstance(item, dict):
            continue
        closes = [value for value in (item.get("close") or []) if value is not None]
        price = item.get("fulldayPrice") or (closes[-1] if closes else None)
        previous = item.get("previousClose") or item.get("chartPreviousClose")
        if price is None:
            continue
        stamps = item.get("timestamp") or []
        change = price - previous if previous else 0
        out[canonical] = {
            "price": _round(price),
            "change": _round(change),
            "changePct": _round((change / previous * 100) if previous else 0),
            "volume": 0,
            "time": int(stamps[-1]) * 1000 if stamps else None,
            "live": True,
        }
    return out


def fetch_overview(symbol: str):
    canonical = canonical_symbol(symbol)
    cached = _cache_get(("overview", canonical))
    if cached is not None:
        return {**cached, "symbol": symbol, "cached": True}

    started = time.perf_counter()
    frame = yf.Ticker(canonical).history(
        period="1y", interval="1d", auto_adjust=False, raise_errors=True
    )
    if frame is None or frame.empty:
        raise LookupError(f"No daily history for {symbol}.")

    closes = frame["Close"].dropna()
    if closes.empty:
        raise LookupError(f"No daily closes for {symbol}.")

    last_time = closes.index[-1]
    last = float(closes.iloc[-1])
    previous = float(closes.iloc[-2]) if len(closes) > 1 else last

    def change_since(moment):
        subset = closes[closes.index <= moment]
        if subset.empty:
            return None
        base = float(subset.iloc[-1])
        return round((last / base - 1) * 100, 2) if base else None

    import pandas as pd  # local import keeps module import light

    year_start = pd.Timestamp(year=last_time.year, month=1, day=1)
    if last_time.tz is not None:
        year_start = year_start.tz_localize(last_time.tz)

    performance = {
        "1W": change_since(last_time - pd.Timedelta(days=7)),
        "1M": change_since(last_time - pd.Timedelta(days=30)),
        "3M": change_since(last_time - pd.Timedelta(days=91)),
        "6M": change_since(last_time - pd.Timedelta(days=182)),
        "YTD": change_since(year_start),
        "1Y": change_since(last_time - pd.Timedelta(days=365)),
    }

    volumes = frame["Volume"].dropna() if "Volume" in frame else None
    avg_volume = int(volumes.tail(30).mean()) if volumes is not None and len(volumes) else 0
    meta = resolve_meta(symbol)

    payload = {
        "symbol": symbol,
        "resolvedSymbol": canonical,
        "last": round(last, 6),
        "previousClose": round(previous, 6),
        "change": round(last - previous, 6),
        "changePct": round(((last - previous) / previous * 100) if previous else 0, 3),
        "high52": round(float(closes.tail(252).max()), 6),
        "low52": round(float(closes.tail(252).min()), 6),
        "avgVolume30": avg_volume,
        "performance": performance,
        "name": meta.get("name"),
        "exchange": meta.get("exchange"),
        "type": meta.get("type"),
        "fetchMs": round((time.perf_counter() - started) * 1000, 1),
        "cached": False,
    }
    _cache_set(("overview", canonical), payload)
    return payload


def search_symbols(query: str):
    key = ("search", query.lower())
    cached = _cache_get(key)
    if cached is not None:
        return cached

    needle = query.lower()
    results = []
    seen = set()

    def add(symbol, name, exchange, kind):
        if not symbol or symbol.upper() in seen:
            return
        seen.add(symbol.upper())
        results.append(
            {"symbol": symbol, "name": name or symbol, "exchange": exchange or "", "type": kind or ""}
        )

    # Forex / commodities / indices the app knows by short names first, because
    # Yahoo's search often misses aliases such as XAUUSD.
    for symbol, name, exchange, kind in STATIC_INSTRUMENTS:
        if needle in symbol.lower() or needle in name.lower():
            add(symbol, name, exchange, kind)

    synthetic_query = any(word in needle for word in ("synthetic", "deriv", "indices"))
    for symbol, name, exchange, kind in deriv_feed.META:
        if synthetic_query or needle in symbol.lower() or needle in name.lower():
            add(symbol, name, exchange, kind)

    for alias, target in SEARCH_ALIASES.items():
        if needle in alias or alias in needle:
            meta = resolve_meta(target)
            if meta:
                add(target, meta.get("name"), meta.get("exchange"), meta.get("type"))

    try:
        found = yf.Search(query, max_results=12, enable_fuzzy_query=True).quotes or []
    except Exception:
        found = []

    allowed = {"EQUITY", "ETF", "INDEX", "CRYPTOCURRENCY", "CURRENCY", "MUTUALFUND"}
    for item in found:
        symbol = item.get("symbol")
        if not symbol:
            continue
        kind = (item.get("quoteType") or "").upper()
        if kind and kind not in allowed:
            continue
        add(
            symbol,
            item.get("shortname") or item.get("longname"),
            item.get("exchDisp") or item.get("exchange"),
            item.get("typeDisp") or kind.title(),
        )
        if len(results) >= 10:
            break

    results = results[:10]
    _cache_set(key, results)
    return results


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/api/meta")
def api_meta():
    return jsonify(
        {
            "port": PORT,
            "defaultSymbol": DEFAULT_SYMBOL,
            "defaultInterval": "1d",
            "defaultRange": "6mo",
            "intervals": [
                {
                    "id": key,
                    "label": spec["label"],
                    "ranges": [{"id": r, "label": RANGE_LABELS[r]} for r in spec["ranges"]],
                }
                for key, spec in INTERVALS.items()
            ],
            "popular": [
                {"symbol": s, "name": n, "exchange": ex, "type": t}
                for s, n, ex, t in STATIC_INSTRUMENTS
                if s in POPULAR_SYMBOLS
            ],
            # The browser used to fall back to its bundled catalog here; send
            # the whole list so every pair (all crypto, NSE, futures) is in the
            # picker and can be grouped into categories.
            "instruments": [
                {
                    "symbol": s,
                    "name": n,
                    "exchange": ex,
                    "type": t,
                    "category": INSTRUMENT_CATEGORIES.get(s, ""),
                }
                for s, n, ex, t in STATIC_INSTRUMENTS
            ],
            "categories": list(
                dict.fromkeys(
                    INSTRUMENT_CATEGORIES.get(s, "")
                    for s, _n, _ex, _t in STATIC_INSTRUMENTS
                    if INSTRUMENT_CATEGORIES.get(s)
                )
            ),
        }
    )


@app.get("/api/factory")
def api_factory():
    payload = fetch_factory_news()
    ready = ensure_globe_data()
    payload = {
        **payload,
        "now": int(time.time() * 1000),
        "globe": {
            "ready": ready,
            "url": "/static/data/globe.bin",
            "metaUrl": "/static/data/globe.json",
        },
    }
    return jsonify(payload)


@app.get("/api/history")
def api_history():
    symbol = (request.args.get("symbol") or "").strip().upper()
    interval = (request.args.get("interval") or "1d").strip()
    rng = (request.args.get("range") or "6mo").strip()

    if not SYMBOL_RE.match(symbol):
        return jsonify({"error": "Invalid or missing symbol."}), 400
    if interval not in INTERVALS:
        return jsonify({"error": f"Unsupported interval: {interval}"}), 400
    if rng not in INTERVALS[interval]["ranges"]:
        return jsonify({"error": f"Range {rng} is not available for {interval} bars."}), 400

    if deriv_feed.is_deriv(symbol):
        try:
            return jsonify(deriv_feed.candles(symbol, interval, rng))
        except LookupError as exc:
            return jsonify({"error": str(exc)}), 404
        except Exception as exc:
            return jsonify({"error": f"Could not load data: {exc}"}), 502

    # Intraday spot charts are built from the spot feed alone, so there is no
    # Yahoo history to shift and no seam between the candles and the live tick.
    live_candles = fetch_biquote_history(symbol, interval, rng)
    if live_candles:
        return jsonify(live_candles)

    try:
        payload = fetch_history(symbol, interval, rng)
    except LookupError as exc:
        return jsonify({"error": str(exc)}), 404
    except RuntimeError as exc:
        return jsonify({"error": f"Could not load data: {exc}"}), 502

    # Daily/weekly spot charts still start from Yahoo history. Shift it onto the
    # live spot basis so the newest candle, quote and last-price line all agree.
    tick = spot_tape.snapshot(symbol)
    if tick:
        reference = None
        tape = live_tape.snapshot(symbol, interval)
        if tape:
            reference = tape.get("price")
        payload = align_history_to_spot(payload, tick, reference)
    return jsonify(payload)


@app.get("/api/live")
def api_live():
    symbol = (request.args.get("symbol") or "").strip().upper()
    interval = (request.args.get("interval") or "15m").strip()
    if not SYMBOL_RE.match(symbol):
        return jsonify({"error": "Invalid or missing symbol."}), 400
    if interval not in INTERVALS:
        return jsonify({"error": f"Unsupported interval: {interval}"}), 400
    if deriv_feed.is_deriv(symbol):
        tick = deriv_feed.tape.snapshot(symbol)
        if not tick:
            return jsonify({"error": "Deriv feed unavailable for this symbol."}), 503
        return jsonify(
            {
                **tick,
                "resolvedSymbol": symbol,
                "interval": interval,
                "liveInterval": interval,
                "bars": [],
                "marketTime": tick.get("timestamp"),
                "spot": _spot_meta(tick),
            }
        )
    spot = spot_tape.snapshot(symbol)
    # Intraday Biquote bars are authoritative for the MT5 spot symbols, so that
    # path does not wait on Yahoo at all. 24/7 gold has no Biquote bars, so it
    # uses the tape history shifted onto its live spot instead.
    if spot and symbol in SPOT_SYMBOLS and interval in BIQUOTE_INTERVALS:
        return jsonify(spot_live_payload(None, spot, interval))
    payload = live_tape.snapshot(symbol, interval)
    if spot:
        return jsonify(spot_live_payload(payload, spot, interval))
    if payload is None:
        return jsonify({"error": "Live tape unavailable for this symbol."}), 503
    return jsonify(payload)


@app.get("/api/stream")
def api_stream():
    """Server-sent spot ticks for the active chart."""
    symbol = (request.args.get("symbol") or "").strip().upper()
    synthetic = deriv_feed.is_deriv(symbol)

    def generate():
        if synthetic:
            if not deriv_feed.tape.subscribe(symbol):
                yield "event: unsupported\ndata: {}\n\n"
                return
        elif not is_spot_symbol(symbol):
            yield "event: unsupported\ndata: {}\n\n"
            return
        else:
            spot_tape.subscribe(symbol)
        last_key = None
        last_beat = 0.0
        refreshed = 0.0
        started = time.time()
        while time.time() - started < 3600:
            if synthetic:
                # Re-subscribing refreshes the idle timer: without this the
                # tape would drop a chart that has been open for 3 minutes.
                now = time.time()
                if now - refreshed > 10:
                    deriv_feed.tape.subscribe(symbol)
                    refreshed = now
                tick = deriv_feed.tape.peek(symbol)
            else:
                tick = spot_tape.snapshot(symbol)
            if tick:
                key = (tick["price"], tick["bid"], tick["ask"], tick["timestamp"])
                if key != last_key:
                    yield f"data: {json.dumps(tick)}\n\n"
                    last_key = key
            now = time.time()
            if now - last_beat > 10:
                yield ": keep-alive\n\n"
                last_beat = now
            time.sleep(0.02)

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@app.get("/api/quotes")
def api_quotes():
    requested: list[str] = []
    for part in (request.args.get("symbols") or "").split(","):
        symbol = part.strip().upper()
        if symbol and SYMBOL_RE.match(symbol) and symbol not in requested:
            requested.append(symbol)
    if not requested:
        return jsonify({"results": []})
    requested = requested[:15]

    cached = _cache_get(("quotes", tuple(requested)))
    if cached is not None:
        return jsonify({"results": cached})

    synthetic = [symbol for symbol in requested if deriv_feed.is_deriv(symbol)]
    others = [symbol for symbol in requested if not deriv_feed.is_deriv(symbol)]
    # One shared subscription for the whole synthetic watchlist, collected on a
    # side thread while Yahoo's quotes are in flight: a per-symbol fallback
    # would open a WebSocket for every cold symbol and take seconds each.
    synthetic_ticks: dict[str, dict] = {}
    synthetic_wait = None
    if synthetic:
        synthetic_wait = threading.Thread(
            target=lambda: synthetic_ticks.update(deriv_feed.tape.quotes(synthetic, timeout=6.0)),
            name="deriv-quotes",
            daemon=True,
        )
        synthetic_wait.start()
    canonical_of = {symbol: canonical_symbol(symbol) for symbol in others}
    canonicals = list(dict.fromkeys(canonical_of[symbol] for symbol in others))
    spot_quotes = fetch_spot_ticks(others) if others else {}
    quotes: dict[str, dict] = fetch_spark_quotes(canonicals) if canonicals else {}
    missing = [canonical for canonical in canonicals if canonical not in quotes]

    def record(canonical, closes, volumes):
        closes = closes.dropna()
        if closes.empty:
            return
        price = float(closes.iloc[-1])
        previous = float(closes.iloc[-2]) if len(closes) > 1 else price
        volume = 0
        if volumes is not None:
            volumes = volumes.dropna()
            if not volumes.empty:
                volume = int(volumes.iloc[-1])
        change = price - previous
        quotes[canonical] = {
            "price": round(price, 6),
            "change": round(change, 6),
            "changePct": round((change / previous * 100) if previous else 0, 3),
            "volume": volume,
        }

    frame = None
    if missing:
        try:
            frame = yf.download(
                tickers=" ".join(missing),
                period="5d",
                interval="1d",
                group_by="ticker",
                auto_adjust=False,
                progress=False,
                threads=True,
                timeout=15,
            )
        except Exception:
            frame = None

    if frame is not None and not frame.empty:
        multi = isinstance(frame.columns, pd.MultiIndex)
        for canonical in missing:
            try:
                sub = frame[canonical] if multi else frame
                record(canonical, sub["Close"], sub["Volume"] if "Volume" in sub else None)
            except Exception:
                continue

    # yfinance's batch downloader sometimes silently omits a ticker; retry those
    # individually so the watchlist has no holes.
    for canonical in missing:
        if canonical in quotes:
            continue
        try:
            history = yf.Ticker(canonical).history(
                period="5d", interval="1d", auto_adjust=False, raise_errors=True
            )
            if history is None or history.empty:
                continue
            record(
                canonical,
                history["Close"],
                history["Volume"] if "Volume" in history else None,
            )
        except Exception:
            continue

    if synthetic_wait is not None:
        synthetic_wait.join(6.0)

    results = []
    for symbol in requested:
        if symbol in synthetic:
            tick = synthetic_ticks.get(symbol)
            if not tick:
                continue
            results.append(
                {
                    "symbol": symbol,
                    "price": tick["price"],
                    "previousClose": tick.get("previousClose"),
                    "change": tick.get("change"),
                    "changePct": tick.get("changePct"),
                    "volume": 0,
                    "time": tick.get("timestamp"),
                    "live": not tick.get("stale"),
                    "feed": tick.get("feed"),
                    "marketState": tick.get("marketState"),
                    "name": deriv_feed.NAMES.get(symbol),
                    "exchange": "DERIV",
                    "type": "Synthetic",
                    "spot": _spot_meta(tick),
                }
            )
            continue
        base = quotes.get(canonical_of[symbol]) or {}
        spot = spot_quotes.get(symbol)
        if spot:
            quote = {
                "price": spot["price"],
                "previousClose": spot.get("previousClose"),
                "change": spot.get("change"),
                "changePct": spot.get("changePct"),
                "volume": base.get("volume", 0),
                "time": spot.get("timestamp"),
                "live": not spot["stale"],
                "feed": spot["feed"],
                "marketState": spot.get("marketState"),
                "spot": _spot_meta(spot),
            }
        else:
            quote = base
        if quote:
            meta = resolve_meta(symbol) or resolve_meta(canonical_of[symbol])
            results.append(
                {
                    "symbol": symbol,
                    **quote,
                    "name": meta.get("name"),
                    "exchange": meta.get("exchange"),
                    "type": meta.get("type"),
                    "time": quote.get("time"),
                    "live": bool(quote.get("live")),
                }
            )

    _cache_set(("quotes", tuple(requested)), results)
    return jsonify({"results": results})


@app.get("/api/overview")
def api_overview():
    symbol = (request.args.get("symbol") or "").strip().upper()
    if not SYMBOL_RE.match(symbol):
        return jsonify({"error": "Invalid or missing symbol."}), 400
    if deriv_feed.is_deriv(symbol):
        try:
            payload = deriv_feed.overview(symbol)
        except LookupError as exc:
            return jsonify({"error": str(exc)}), 404
        except Exception as exc:
            return jsonify({"error": f"Could not load overview: {exc}"}), 502
        tick = deriv_feed.tape.peek(symbol)
        if tick and tick.get("price"):
            previous = tick.get("previousClose")
            payload = {
                **payload,
                "last": tick["price"],
                "previousClose": previous,
                "change": tick.get("change"),
                "changePct": tick.get("changePct"),
                "feed": tick["feed"],
            }
        return jsonify(payload)
    try:
        payload = fetch_overview(symbol)
    except LookupError as exc:
        return jsonify({"error": str(exc)}), 404
    except Exception as exc:
        return jsonify({"error": f"Could not load overview: {exc}"}), 502
    tick = spot_tape.peek(symbol)
    if tick:
        payload = align_overview_to_spot(payload, tick)
    return jsonify(payload)


@app.get("/api/workspace")
def api_workspace_get():
    payload = load_workspace()
    return jsonify(payload if isinstance(payload, dict) else {})


@app.put("/api/workspace")
def api_workspace_put():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Workspace payload must be a JSON object."}), 400

    payload["savedAt"] = int(time.time() * 1000)
    if len(json.dumps(payload)) > 512_000:
        return jsonify({"error": "Workspace is too large."}), 413

    try:
        save_workspace(payload)
    except (OSError, sqlite3.Error) as exc:
        return jsonify({"error": f"Could not persist workspace: {exc}"}), 500
    return jsonify({"ok": True, "savedAt": payload["savedAt"]})


@app.get("/api/search")
def api_search():
    query = (request.args.get("q") or "").strip()
    if len(query) < 1:
        return jsonify({"results": []})
    if len(query) > 40:
        query = query[:40]
    try:
        return jsonify({"results": search_symbols(query)})
    except Exception:
        return jsonify({"results": []})


def warm_cache():
    """Keep the default charts hot so the first paint is usually cache-fast."""
    time.sleep(0.4)
    # Warm the calendar in the background so the first Factory open is instant.
    try:
        _refresh_factory_news_async()
    except Exception:
        pass
    tick = 0
    while True:
        try:
            # Refresh the intraday default every minute; daily frames less often.
            fetch_history(DEFAULT_SYMBOL, "15m", "1mo")
            if tick % 5 == 0:
                fetch_history(DEFAULT_SYMBOL, "1d", "6mo")
                fetch_history("EURUSD", "1d", "6mo")
        except Exception:
            pass
        tick += 1
        time.sleep(60)


if __name__ == "__main__":
    threading.Thread(target=warm_cache, daemon=True).start()
    app.run(host=HOST, port=PORT, threaded=True, debug=False)
