import { Chart } from './chart';
import { BUILTIN_INDICATORS, INDICATOR_TEMPLATE, runIndicator } from './indicators';
import { INSTRUMENTS, POPULAR_INSTRUMENTS, lookupInstrument, searchInstruments } from './instruments';
import { initFactory } from './factory';
import * as ta from './ta';

const $ = (id) => document.getElementById(id);

const SNAPSHOT_KEY = 'pyview.snapshot.v1';
const COOKIE_KEY = 'pyview_settings';
const COOKIE_DAYS = 180;
const COOKIE_LIMIT = 3800;
const CHART_TYPES = new Set(['candles', 'hollow', 'bars', 'line', 'area', 'heikin']);
const TABS = new Set(['summary', 'indicators', 'objects', 'watchlist', 'alerts', 'settings']);
const DEFAULT_SYMBOL = 'XAUUSD';
const DEFAULT_NAME = 'Gold / U.S. Dollar';
const CHART_TYPE_LABELS = {
  candles: 'Candles',
  hollow: 'Hollow candles',
  bars: 'OHLC bars',
  line: 'Line',
  area: 'Area',
  heikin: 'Heikin Ashi',
};
const HISTORY_CACHE_LIMIT = 40;
const OVERVIEW_CACHE_TTL = 300000;
const MAX_DRAWINGS_PER_BUCKET = 400;
const MAX_DRAWING_BUCKETS = 120;
const DRAWING_TYPES = new Set([
  'trendline',
  'hline',
  'rect',
  'fib',
  'measure',
  'longpos',
  'shortpos',
  'frvp',
]);
const POSITION_DRAWING_TYPES = new Set(['longpos', 'shortpos']);
const DRAWING_KEY_RE = /^[A-Za-z0-9.^=\-]{1,24}\|[A-Za-z0-9*]{1,6}$/;

const RANGE_PREFERENCE = ['6mo', '1mo', '3mo', '1y', '5d', '1d', '2y', '5y', 'ytd', 'max'];
const RANGE_LABELS = {
  '1d': '1D',
  '5d': '5D',
  '1mo': '1M',
  '3mo': '3M',
  '6mo': '6M',
  ytd: 'YTD',
  '1y': '1Y',
  '2y': '2Y',
  '5y': '5Y',
  max: 'All',
};
// Mirrors the data service so the toolbar, symbol list and chart still work
// while /api/meta is slow or the backend is restarting.
const FALLBACK_INTERVALS = [
  { id: '1m', label: '1m', ranges: ['1d', '5d'] },
  { id: '5m', label: '5m', ranges: ['1d', '5d', '1mo', '3mo'] },
  { id: '15m', label: '15m', ranges: ['1d', '5d', '1mo', '3mo'] },
  { id: '30m', label: '30m', ranges: ['1d', '5d', '1mo', '3mo'] },
  { id: '1h', label: '1h', ranges: ['1d', '5d', '1mo', '3mo'] },
  { id: '1d', label: '1D', ranges: ['1d', '5d', '1mo', '3mo', '6mo', 'ytd', '1y', '2y', '5y', 'max'] },
  { id: '1wk', label: '1W', ranges: ['3mo', '6mo', 'ytd', '1y', '2y', '5y', 'max'] },
  { id: '1mo', label: '1M', ranges: ['1y', '2y', '5y', 'max'] },
];
const OFFLINE_META_MESSAGE = 'Data service unreachable — the built-in symbol list still works.';

function fallbackMeta() {
  return {
    defaultSymbol: DEFAULT_SYMBOL,
    defaultInterval: '1d',
    defaultRange: '6mo',
    intervals: FALLBACK_INTERVALS.map((spec) => ({
      id: spec.id,
      label: spec.label,
      ranges: spec.ranges.map((id) => ({ id, label: RANGE_LABELS[id] || id })),
    })),
    popular: POPULAR_INSTRUMENTS,
  };
}
const SYMBOL_RE = /^[A-Za-z0-9.^=\-]{1,24}$/;
const INTRADAY = new Set(['15s', '30s', '1m', '3m', '5m', '15m', '30m', '45m', '1h', '2h', '4h', '6h']);
const SECOND_INTERVALS = new Set(['15s', '30s']);
const DEFAULT_FAVOURITES = ['1m', '5m', '15m', '1h', '4h', '1d'];
const MAX_DATA_ROWS = 150;
const DEFAULT_WATCHLIST = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'BTC-USD'];
const VOLUME_INDICATOR_ID = 'builtin:volume';
const DEFAULT_SETTINGS = {
  chartType: 'candles',
  logScale: false,
  showGrid: true,
  background: '#131722',
  gridColor: '#1e2430',
  upColor: '#089981',
  downColor: '#f23645',
  upBorderColor: '#089981',
  downBorderColor: '#f23645',
  upWickColor: '#089981',
  downWickColor: '#f23645',
  borderVisible: true,
  wickVisible: true,
  lineColor: '#2962ff',
  // Spot feeds stream by default, so a fresh chart moves without pressing
  // Live; the toggle still turns the tape off for anyone who wants it.
  live: true,
  liveOff: false,
  timezone: '',
  chartShift: 10,
  panelWidth: 360,
  favouriteIntervals: [...DEFAULT_FAVOURITES],
};

const PANEL_MIN_WIDTH = 260;
const PANEL_MAX_WIDTH = 720;

// Keep at least ~420px of chart next to the panel, whatever the window size.
const clampPanelWidth = (value) => {
  const fit = Math.max(PANEL_MIN_WIDTH, (typeof window === 'undefined' ? 1280 : window.innerWidth) - 420);
  const max = Math.min(PANEL_MAX_WIDTH, fit);
  return Math.min(Math.max(Math.round(Number(value) || 360), PANEL_MIN_WIDTH), max);
};

const clampShift = (value) => Math.min(Math.max(Math.round(Number(value) || 0), 0), 60);

const chart = new Chart($('chart'), $('chart-overlay'));



const state = {
  meta: null,
  symbol: DEFAULT_SYMBOL,
  name: DEFAULT_NAME,
  interval: '1d',
  range: '6mo',
  candles: [],
  dataMeta: null,
  active: [],
  customs: [],
  results: [],
  errors: new Map(),
  expanded: new Set(),
  tab: 'watchlist',
  instrument: { symbol: DEFAULT_SYMBOL, name: DEFAULT_NAME, exchange: 'FX', type: 'Commodity' },
  settings: { ...DEFAULT_SETTINGS },
  watchlist: [...DEFAULT_WATCHLIST],
  quotes: new Map(),
  drawings: {},
  views: {},
  viewRestoredKey: null,
  alerts: [],
  overview: null,
  lastSummary: null,
  undoStack: [],
  redoStack: [],
  applyingHistory: false,
  replay: null,
  token: 0,
  liveTimer: null,
  liveInFlight: false,
  livePrice: null,
  livePrevClose: null,
  liveBarTime: null,
  spot: null,
  spotStream: null,
  lastRefreshAt: 0,
  quoteTimer: null,
  clockTimer: null,
  serverSaveTimer: null,
  statusText: 'Connecting…',
  renderStats: null,
  searchResults: [],
  searchIndex: -1,
  searchTimer: null,
  searchToken: 0,
  metaOffline: false,
  metaRetry: null,
  chartDrawingKey: null,
  editingId: null,
  // Legacy workspaces stored volume as a chart setting; it is migrated into
  // the indicator list the first time such a workspace is loaded.
  legacyShowVolume: false,
};

const historyCache = new Map();
const overviewCache = new Map();

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/* ------------------------------------------------------------------ utils */

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtNumber(value, digits = chart.precision) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatCompact(value) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return String(Math.round(value));
}

function formatWatchPrice(value) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 5,
    maximumFractionDigits: 5,
  });
}

function candleColumns(rows) {
  const data = { time: [], open: [], high: [], low: [], close: [], volume: [] };
  for (const [time, open, high, low, close, volume] of rows) {
    data.time.push(time);
    data.open.push(open);
    data.high.push(high);
    data.low.push(low);
    data.close.push(close);
    data.volume.push(volume);
  }
  return data;
}

function lastValue(series) {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i] != null) return series[i];
  }
  return null;
}

function intervalLabel() {
  return state.meta?.intervals.find((item) => item.id === state.interval)?.label || state.interval;
}

function rangeLabel() {
  return (
    state.meta?.intervals
      .find((item) => item.id === state.interval)
      ?.ranges.find((item) => item.id === state.range)?.label || state.range
  );
}

const isPositionDrawing = (drawing) => Boolean(drawing) && POSITION_DRAWING_TYPES.has(drawing.type);

function drawingKey() {
  return `${state.symbol}|${state.interval}`;
}

// Positions are trades, not timeframe annotations: they are stored once per
// symbol (the `*` bucket) and drawn on every interval at the same timestamps.
function sharedDrawingKey() {
  return `${state.symbol}|*`;
}

function drawingBucket(key) {
  const bucket = state.drawings[key];
  return Array.isArray(bucket) ? bucket : [];
}

/**
 * Positions plus anything drawn on the current interval, by id. Positions are
 * symbol-wide, so every saved copy is included no matter which timeframe
 * bucket it was written to by an older build. Non-position drawings stay
 * scoped to the interval they were drawn on.
 */
function drawingsForCurrent() {
  const out = [];
  const ids = new Set();
  for (const [key, list] of Object.entries(state.drawings)) {
    if (!Array.isArray(list) || key.split('|')[0] !== state.symbol) continue;
    const current = key === drawingKey();
    for (const drawing of list) {
      if (!drawing || ids.has(drawing.id)) continue;
      const position = isPositionDrawing(drawing);
      if (!position && !current) continue;
      // A position saved by an older build has no timestamp yet. Its bar index
      // is only meaningful on the interval it was stored under, so it must not
      // adopt a candle from another interval's data (that would permanently
      // capture the wrong time). It appears everywhere once its own interval
      // has loaded it and stamped it.
      if (position && !current && !Number.isFinite(drawing.p1?.time)) continue;
      ids.add(drawing.id);
      out.push(drawing);
    }
  }
  return out;
}

function syncChartDrawings() {
  chart.setDrawings(drawingsForCurrent());
}

// A position saved by an older build sits in a per-interval bucket. Once it is
// loaded (so it can adopt its candle timestamp), consolidate every copy into
// the shared bucket and drop the per-interval duplicates.
function adoptSharedPositions() {
  const sharedKey = sharedDrawingKey();
  const shared = drawingBucket(sharedKey).slice();
  const ids = new Set(shared.map((drawing) => drawing.id));
  let changed = false;
  for (const key of Object.keys(state.drawings)) {
    if (key === sharedKey || key.split('|')[0] !== state.symbol) continue;
    const list = Array.isArray(state.drawings[key]) ? state.drawings[key] : [];
    const positions = list.filter(isPositionDrawing).filter((drawing) => Number.isFinite(drawing.p1?.time));
    if (!positions.length) continue;
    for (const drawing of positions) {
      if (ids.has(drawing.id)) continue;
      ids.add(drawing.id);
      shared.push(drawing);
    }
    const rest = list.filter((drawing) => !positions.includes(drawing));
    if (rest.length) state.drawings[key] = rest;
    else delete state.drawings[key];
    changed = true;
  }
  if (!changed) return;
  state.drawings[sharedKey] = shared;
  syncChartDrawings();
  saveDrawings();
}

let statusPaintedAt = 0;

// onRenderStats fires every animation frame while panning; the readout does
// not need to be re-laid-out that often, so it is throttled unless forced.
function renderStatus(force = false) {
  const now = performance.now();
  if (!force && now - statusPaintedAt < 200) return;
  statusPaintedAt = now;
  const draw = state.renderStats ? ` · draw ${state.renderStats.ms.toFixed(1)} ms` : '';
  $('status').textContent = `${state.statusText}${draw}`;
}

function setStatus(text) {
  state.statusText = text;
  renderStatus(true);
}

function showMessage(text, isError = false) {
  const element = $('chart-message');
  element.hidden = false;
  element.textContent = text;
  element.classList.toggle('error', Boolean(isError));
}

function hideMessage() {
  const element = $('chart-message');
  element.hidden = true;
  element.textContent = '';
  element.classList.remove('error');
}

function setLoading(loading) {
  if (loading) showMessage('Loading chart…');
  else if ($('chart-message').textContent === 'Loading chart…') hideMessage();
}

async function fetchJSON(url, { timeout = 20000 } = {}) {
  // A stalled backend must not leave the chart on "Loading chart…" forever.
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
  try {
    const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status})`);
    return payload;
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('Request timed out');
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* -------------------------------------------------------------- persistence */

function parseStored(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const isHexColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function readLocalSnapshot() {
  const snapshot = parseStored(SNAPSHOT_KEY);
  return snapshot && typeof snapshot === 'object' ? snapshot : null;
}

/* ------------------------------------------------- drawing sanitisation */
// A workspace comes from localStorage or the API and is edited by the user; a
// malformed object (older build, hand-edited JSON, interrupted write) must not
// be able to crash the renderer, so every stored drawing is rebuilt from the
// fields the chart understands.

const finiteOrNull = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

function sanitizePoint(point) {
  if (!point || typeof point !== 'object') return null;
  const index = finiteOrNull(point.index);
  const price = finiteOrNull(point.price);
  if (index === null || price === null) return null;
  if (Math.abs(index) > 1e6 || Math.abs(price) > 1e12) return null;
  const time = finiteOrNull(point.time);
  const clean: { index: number; price: number; time?: number } = { index, price };
  if (time !== null && Math.abs(time) < 1e15) clean.time = time;
  return clean;
}

function sanitizeDrawing(drawing) {
  if (!drawing || typeof drawing !== 'object') return null;
  if (!DRAWING_TYPES.has(drawing.type)) return null;
  const p1 = sanitizePoint(drawing.p1);
  if (!p1) return null;
  const p2 = drawing.p2 ? sanitizePoint(drawing.p2) : null;
  const id =
    typeof drawing.id === 'string' && drawing.id.length <= 80 ? drawing.id : `drawing-${uid()}`;
  const clean: Record<string, unknown> = { id, type: drawing.type, p1 };
  if (p2) clean.p2 = p2;
  if (drawing.levels && typeof drawing.levels === 'object') {
    const entry = finiteOrNull(drawing.levels.entry);
    const stop = finiteOrNull(drawing.levels.stop);
    const target = finiteOrNull(drawing.levels.target);
    if (entry !== null && stop !== null && target !== null) {
      clean.levels = { entry, stop, target };
    }
  }
  if (drawing.settings && typeof drawing.settings === 'object') {
    const settings: Record<string, number | boolean> = {};
    for (const key of [
      'accountSize',
      'riskPercent',
      'lotSize',
      'leverage',
      'qtyPrecision',
      'rows',
      'valueArea',
    ]) {
      const value = finiteOrNull(drawing.settings[key]);
      if (value !== null) settings[key] = value;
    }
    if (typeof drawing.settings.showLevels === 'boolean') {
      settings.showLevels = drawing.settings.showLevels;
    }
    if (Object.keys(settings).length) clean.settings = settings;
  }
  return clean;
}

function sanitizeDrawings(raw) {
  const out: Record<string, unknown[]> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let buckets = 0;
  for (const [key, list] of Object.entries(raw)) {
    if (!DRAWING_KEY_RE.test(key) || !Array.isArray(list)) continue;
    buckets += 1;
    if (buckets > MAX_DRAWING_BUCKETS) break;
    const clean = [];
    const ids = new Set();
    for (const drawing of list) {
      if (clean.length >= MAX_DRAWINGS_PER_BUCKET) break;
      const item = sanitizeDrawing(drawing);
      if (!item || ids.has(item.id)) continue;
      ids.add(item.id);
      clean.push(item);
    }
    if (clean.length) out[key] = clean;
  }
  return out;
}

function applySnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false;

  if (typeof snapshot.symbol === 'string' && SYMBOL_RE.test(snapshot.symbol)) {
    state.symbol = snapshot.symbol.toUpperCase();
  }
  if (typeof snapshot.name === 'string' && snapshot.name) state.name = snapshot.name;
  if (snapshot.instrument && typeof snapshot.instrument === 'object') {
    state.instrument = {
      symbol: state.symbol,
      name: snapshot.instrument.name || state.name,
      exchange: snapshot.instrument.exchange || '',
      type: snapshot.instrument.type || '',
    };
  }
  if (state.meta?.intervals.some((item) => item.id === snapshot.interval)) {
    state.interval = snapshot.interval;
  }
  const spec = state.meta?.intervals.find((item) => item.id === state.interval);
  if (spec?.ranges.some((item) => item.id === snapshot.range)) state.range = snapshot.range;

  if (snapshot.settings && typeof snapshot.settings === 'object') {
    state.settings = { ...DEFAULT_SETTINGS, ...snapshot.settings };
    if (!CHART_TYPES.has(state.settings.chartType)) state.settings.chartType = 'candles';
    for (const key of [
      'background',
      'gridColor',
      'upColor',
      'downColor',
      'upBorderColor',
      'downBorderColor',
      'upWickColor',
      'downWickColor',
      'lineColor',
    ]) {
      if (!isHexColor(state.settings[key])) state.settings[key] = DEFAULT_SETTINGS[key];
    }
    // Workspaces saved before borders/wicks became editable keep their old
    // look by inheriting the body colour instead of jumping to new defaults.
    const saved = snapshot.settings;
    if (!Object.prototype.hasOwnProperty.call(saved, 'upBorderColor')) {
      state.settings.upBorderColor = state.settings.upColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, 'downBorderColor')) {
      state.settings.downBorderColor = state.settings.downColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, 'upWickColor')) {
      state.settings.upWickColor = state.settings.upBorderColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, 'downWickColor')) {
      state.settings.downWickColor = state.settings.downBorderColor;
    }
    const down = state.settings.downColor.replace('#', '');
    const luminance =
      (0.2126 * parseInt(down.slice(0, 2), 16) +
        0.7152 * parseInt(down.slice(2, 4), 16) +
        0.0722 * parseInt(down.slice(4, 6), 16)) /
      255;
    if (luminance < 0.12 || state.settings.downColor === state.settings.upColor) {
      state.settings.downColor = DEFAULT_SETTINGS.downColor;
    }
    for (const key of ['logScale', 'showGrid', 'live', 'borderVisible', 'wickVisible', 'liveOff']) {
      state.settings[key] = Boolean(state.settings[key]);
    }
    // Workspaces saved before the spot tape was always-on stored live:false;
    // only an explicit tap on Live should keep the stream stopped.
    if (state.settings.liveOff !== true) state.settings.live = true;
    state.settings.timezone = typeof snapshot.settings.timezone === 'string' ? snapshot.settings.timezone : '';
    state.settings.chartShift = clampShift(state.settings.chartShift);
    state.settings.panelWidth = clampPanelWidth(snapshot.settings.panelWidth);
    if (Array.isArray(snapshot.settings.favouriteIntervals)) {
      // Old copies of the workspace stored labels such as "1D", not ids.
      const ids = (state.meta?.intervals || []).map((item) => item.id);
      const normalized = snapshot.settings.favouriteIntervals
        .filter((id) => typeof id === 'string')
        .map((id) => (ids.includes(id) ? id : ids.find((known) => known.toLowerCase() === id.toLowerCase())))
        .filter((id): id is string => Boolean(id));
      state.settings.favouriteIntervals = [...new Set(normalized)].slice(0, 12);
      if (!state.settings.favouriteIntervals.length) {
        state.settings.favouriteIntervals = [...DEFAULT_FAVOURITES];
      }
    }
    if (Object.prototype.hasOwnProperty.call(snapshot.settings, 'showVolume')) {
      state.legacyShowVolume = Boolean(snapshot.settings.showVolume);
      delete (state.settings as Record<string, unknown>).showVolume;
    }
  }

  if (Array.isArray(snapshot.active)) {
    state.active = snapshot.active
      .filter(
        (item) =>
          item &&
          item.id &&
          typeof item.code === 'string' &&
          (item.pane === 'overlay' || item.pane === 'separate'),
      )
      .map((item) => ({
        ...item,
        hidden: Boolean(item.hidden),
        inputs: item.inputs && typeof item.inputs === 'object' ? item.inputs : {},
        styles: item.styles && typeof item.styles === 'object' ? item.styles : {},
      }));
  }
  // Built-in scripts ship with the app. Refresh their stored code so an
  // indicator added in an earlier session picks up the current implementation.
  for (const item of state.active) {
    const source = BUILTIN_INDICATORS.find((entry) => entry.id === (item.sourceId || item.id));
    if (!source) continue;
    item.id = source.id;
    item.sourceId = source.id;
    item.name = source.name;
    item.pane = source.pane;
    item.code = source.code;
    item.allowEmpty = source.allowEmpty;
  }
  if (state.legacyShowVolume && !state.active.some((item) => item.id === VOLUME_INDICATOR_ID)) {
    state.active.unshift(createVolumeIndicator());
  }
  state.legacyShowVolume = false;
  if (TABS.has(snapshot.tab)) state.tab = snapshot.tab;
  if (Array.isArray(snapshot.watchlist)) {
    state.watchlist = snapshot.watchlist
      .filter((symbol) => typeof symbol === 'string' && SYMBOL_RE.test(symbol))
      .slice(0, 15);
  }
  if (Array.isArray(snapshot.alerts)) {
    state.alerts = snapshot.alerts
      .filter((alert) => alert && SYMBOL_RE.test(String(alert.symbol || '')))
      .map((alert) => ({
        id: alert.id || uid(),
        symbol: String(alert.symbol).toUpperCase(),
        price: Number(alert.price) || 0,
        direction: alert.direction === 'below' ? 'below' : 'above',
        triggered: Boolean(alert.triggered),
        createdAt: Number(alert.createdAt) || Date.now(),
      }))
      .slice(0, 30);
  }
  if (Array.isArray(snapshot.customs)) {
    state.customs = snapshot.customs.filter((item) => item && item.id && typeof item.code === 'string');
  }
  if (snapshot.drawings && typeof snapshot.drawings === 'object' && !Array.isArray(snapshot.drawings)) {
    state.drawings = sanitizeDrawings(snapshot.drawings);
  }
  // Saved zoom, scroll and price scale per symbol/interval, so a refresh opens
  // the chart exactly where it was left.
  if (snapshot.views && typeof snapshot.views === 'object' && !Array.isArray(snapshot.views)) {
    state.views = {};
    for (const [key, view] of Object.entries(snapshot.views)) {
      if (!view || typeof view !== 'object') continue;
      const offset = Number(view.offset);
      const count = Number(view.count);
      if (!Number.isFinite(offset) || !Number.isFinite(count) || count < 1) continue;
      const scale = view.manualScale;
      state.views[key] = {
        offset,
        count,
        manualScale:
          scale && Number.isFinite(Number(scale.min)) && Number.isFinite(Number(scale.max))
            ? { min: Number(scale.min), max: Number(scale.max) }
            : null,
      };
    }
  }
  return true;
}

function collectSnapshot() {
  return {
    savedAt: Date.now(),
    symbol: state.symbol,
    name: state.name,
    instrument: state.instrument,
    interval: state.interval,
    range: state.range,
    settings: state.settings,
    active: state.active,
    tab: state.tab,
    watchlist: state.watchlist,
    alerts: state.alerts,
    customs: state.customs,
    drawings: state.drawings,
    views: state.views,
  };
}

function cookieProfile() {
  const profile = {
    savedAt: Date.now(),
    symbol: state.symbol,
    name: state.name,
    instrument: state.instrument,
    interval: state.interval,
    range: state.range,
    settings: state.settings,
    watchlist: state.watchlist,
    tab: state.tab,
    active: state.active.map(({ code, ...rest }) => rest),
  };
  // A cookie tops out around 4 KB; keep drawings, code and views out of it.
  if (JSON.stringify(profile).length > COOKIE_LIMIT) delete (profile as { active?: unknown }).active;
  return profile;
}

function writeCookie(name: string, value: string, days: number) {
  const expires = new Date(Date.now() + days * 86400000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; expires=${expires}; SameSite=Lax`;
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function readCookieProfile() {
  const raw = readCookie(COOKIE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function persistState() {
  const snapshot = collectSnapshot();
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    /* storage may be unavailable */
  }
  try {
    writeCookie(COOKIE_KEY, JSON.stringify(cookieProfile()), COOKIE_DAYS);
  } catch {
    /* cookies may be blocked; localStorage and the server copy still hold it */
  }
  // The cookie above is the always-on copy. The server copy is a backup, and
  // Cloudflare's free KV tier allows only 1,000 writes a day, so panning the
  // chart must not burn a write every second. Only send changed snapshots, at
  // most once every two minutes, and back off for hours if the quota is gone.
  clearTimeout(state.serverSaveTimer);
  state.serverSaveTimer = setTimeout(() => {
    const body = JSON.stringify({ ...snapshot, savedAt: 0 });
    if (body === lastServerSaved) return;
    const now = Date.now();
    if (now < lastServerSavedAt + 120000) return;
    lastServerSaved = body;
    lastServerSavedAt = now;
    fetch('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
    })
      .then((response) => {
        if (!response.ok) {
          // Quota or storage trouble: stop hammering and let the cookie lead.
          lastServerSaved = '';
          lastServerSavedAt = Date.now() + 6 * 3600000;
        }
      })
      .catch(() => {
        lastServerSaved = '';
      });
  }, 1200);
}

let lastServerSaved = '';
let lastServerSavedAt = 0;

const saveWorkspace = persistState;
const saveCustoms = persistState;

// Chart view changes fire on every repaint; keep the saved copy in memory right
// away and only write storage once the gesture settles.
let viewPersistTimer = null;
let lastViewSerialized = '';
let suppressViewCapture = false;

function captureChartView() {
  if (suppressViewCapture || !chart.count) return;
  const view = chart.getViewState();
  const serialized = JSON.stringify(view);
  if (serialized === lastViewSerialized) return;
  lastViewSerialized = serialized;
  state.views[drawingKey()] = view;
  clearTimeout(viewPersistTimer);
  viewPersistTimer = setTimeout(() => persistState(), 700);
}
const saveDrawings = persistState;
const saveWatchlist = persistState;

async function loadPersistedState() {
  const local = readLocalSnapshot();
  let server = null;
  try {
    server = await fetchJSON('/api/workspace');
  } catch {
    server = null;
  }
  // Whichever copy was written last wins. A save that failed server-side
  // (offline, 502, page closed inside the debounce) no longer resurrects an
  // older workspace on the next load.
  const serverAt = server && Object.keys(server).length ? Number(server.savedAt) || 0 : 0;
  const localAt = local ? Number(local.savedAt) || 0 : 0;
  const chosen = local && localAt > serverAt ? local : serverAt ? server : local;
  if (chosen) applySnapshot(chosen);
  // The cookie is a settings-only mirror written on every change, so it can be
  // newer than both copies after a fast reload; it never carries drawings or
  // saved views, which the base snapshot above has already restored.
  const cookie = readCookieProfile();
  const cookieAt = cookie ? Number(cookie.savedAt) || 0 : 0;
  if (cookie && cookieAt > Math.max(serverAt, localAt)) applySnapshot(cookie);
  if (chosen && chosen === local && localAt > serverAt) persistState();
  return Boolean(chosen || cookie);
}

/* ------------------------------------------------------------------- data */

function historyTtl() {
  return INTRADAY.has(state.interval) ? 15000 : 60000;
}

function updateSymbolHeader() {
  $('tv-symbol').textContent = state.symbol;
  $('tv-symbol-sub').textContent = state.name || state.instrument?.name || '';
}

function applyHistory(data, { preserveView = false, fromCache = false } = {}) {
  state.candles = data.candles;
  state.dataMeta = data;
  state.livePrice = null;
  state.livePrevClose = null;
  state.spot = null;
  state.liveBarTime = data.candles.length ? data.candles[data.candles.length - 1][0] : null;
  const key = drawingKey();
  suppressViewCapture = true;
  // A different symbol or interval means different bars: detach the outgoing
  // drawings before the new series lands, then attach the right bucket.
  const setKey = `${state.symbol}|${state.interval}`;
  if (state.chartDrawingKey !== setKey) chart.setDrawings([]);
  chart.setData(
    data.candles,
    {
      ...data,
      intervalLabel: intervalLabel(),
      name: state.name,
      exchange: state.instrument?.exchange || '',
      type: state.instrument?.type || '',
    },
    { preserveView },
  );
  // Restore this chart's saved zoom and price scale the first time it is shown
  // after a load; later live refreshes keep whatever the user is looking at.
  if (state.views[key] && state.viewRestoredKey !== key) {
    chart.setViewState(state.views[key]);
    state.viewRestoredKey = key;
  }
  suppressViewCapture = false;
  lastViewSerialized = JSON.stringify(chart.getViewState());
  state.chartDrawingKey = setKey;
  chart.setDrawings(drawingsForCurrent());
  adoptSharedPositions();
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  checkAlerts();
  const timing = data.cached || fromCache ? 'cache' : `${Math.round(Number(data.fetchMs) || 0)} ms`;
  setStatus(`${data.candles.length} bars · ${intervalLabel()} · ${rangeLabel()} · ${timing}`);
  autoLoadOverview();
}

async function loadData({ silent = false, preserveView = false, force = false } = {}) {
  if (state.replay) endReplay(false);
  if (SECOND_INTERVALS.has(state.interval)) {
    // No vendor sells a keyless 15s/30s history, so these charts are built from
    // the live tick stream instead of a REST snapshot.
    if (!state.settings.live) {
      state.settings.live = true;
      setupLive();
    }
    state.token += 1;
    state.candles = [];
    state.dataMeta = { symbol: state.symbol, interval: state.interval, range: state.range, candles: [] };
    state.liveBarTime = null;
    chart.setData([], { symbol: state.symbol, intervalLabel: intervalLabel(), name: state.name });
    recomputeIndicators();
    renderQuote();
    renderSummary();
    renderDataTable();
    renderDetails();
    setLoading(false);
    showMessage(`${intervalLabel()} bars build from the live tick tape — keep this tab open.`, false);
    setStatus(`Waiting for ${intervalLabel()} ticks…`);
    return;
  }
  const token = ++state.token;
  const key = `${state.symbol}|${state.interval}|${state.range}`;
  const cached = historyCache.get(key);
  const isFresh = cached && Date.now() - cached.at < historyTtl();

  if (!force && cached) {
    hideMessage();
    applyHistory(cached.data, { preserveView, fromCache: true });
    if (isFresh) return;
  } else if (!silent) {
    setLoading(true);
  }
  hideMessage();

  try {
    const query = new URLSearchParams({
      symbol: state.symbol,
      interval: state.interval,
      range: state.range,
    });
    const data = await fetchJSON(`/api/history?${query}`);
    if (token !== state.token) return;
    historyCache.set(key, { data, at: Date.now() });
    if (historyCache.size > HISTORY_CACHE_LIMIT) {
      historyCache.delete(historyCache.keys().next().value);
    }
    applyHistory(data, { preserveView: preserveView || Boolean(cached) });
  } catch (error) {
    if (token !== state.token) return;
    if (!cached) {
      state.candles = [];
      state.dataMeta = null;
      chart.setData([], {});
      recomputeIndicators();
      renderQuote();
      renderSummary();
      renderDataTable();
      renderDetails();
      showMessage(error.message, true);
      setStatus('Unable to load data');
    } else {
      setStatus('Refresh failed · showing cached chart');
    }
  } finally {
    if (token === state.token) setLoading(false);
  }
}

async function autoLoadOverview(force = false) {
  const symbol = state.symbol;
  const hit = overviewCache.get(symbol);
  if (!force && hit && Date.now() - hit.at < OVERVIEW_CACHE_TTL) {
    state.overview = hit.data;
    renderDetails();
    return;
  }
  try {
    const data = await fetchJSON(`/api/overview?symbol=${encodeURIComponent(symbol)}`);
    if (state.symbol !== symbol) return;
    overviewCache.set(symbol, { data, at: Date.now() });
    state.overview = data;
    if (data.name && (!state.instrument?.name || state.instrument.name === state.symbol)) {
      state.name = data.name;
    }
    if (state.instrument) {
      state.instrument = {
        symbol,
        name: data.name || state.instrument.name || state.name,
        exchange: data.exchange || state.instrument.exchange || '',
        type: data.type || state.instrument.type || '',
      };
    }
    updateSymbolHeader();
    renderDetails();
  } catch {
    /* the details card falls back to chart data */
  }
}

function renderQuote() {
  const priceElement = $('quote-price');
  const changeElement = $('quote-change');
  const nameElement = $('quote-name');
  updateSymbolHeader();

  if (!state.candles.length) {
    priceElement.textContent = '—';
    changeElement.textContent = '';
    changeElement.className = 'quote-change';
    nameElement.textContent = state.name || state.symbol;
    return;
  }

  const last = state.candles[state.candles.length - 1];
  const previous = state.candles[state.candles.length - 2] || last;
  const price = Number.isFinite(state.livePrice) ? state.livePrice : last[4];
  const base = Number.isFinite(state.livePrevClose) ? state.livePrevClose : previous[4];
  const change = price - base;
  const percent = base ? (change / base) * 100 : 0;
  const sign = change >= 0 ? '+' : '';

  priceElement.textContent = fmtNumber(price);
  changeElement.textContent = `${sign}${fmtNumber(change)} (${sign}${percent.toFixed(2)}%)`;
  changeElement.className = `quote-change ${change >= 0 ? 'up' : 'down'}`;

  nameElement.textContent = [
    state.name || state.symbol,
    state.spot?.feed || state.instrument?.exchange,
    state.instrument?.type,
  ]
    .filter(Boolean)
    .join(' · ');
}

/* ----------------------------------------------------------------- details */

function marketStatus() {
  const spotState = String(state.spot?.marketState || '').toLowerCase();
  if (spotState === 'open') return { open: true, label: 'Market open · live spot' };
  if (spotState === 'closed') return { open: false, label: 'Market closed · last spot' };

  const type = String(state.instrument?.type || '').toLowerCase();
  const now = new Date();
  if (type.includes('crypto')) return { open: true, label: 'Market open · 24/7' };

  if (type.includes('stock') || type.includes('equity') || type.includes('etf') || type.includes('index')) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(now);
      const get = (name) => parts.find((part) => part.type === name)?.value || '';
      const weekday = get('weekday');
      const minutes = Number(get('hour')) * 60 + Number(get('minute'));
      const open = !['Sat', 'Sun'].includes(weekday) && minutes >= 570 && minutes < 960;
      return { open, label: open ? 'Market open' : 'Market closed' };
    } catch {
      return { open: false, label: 'Market hours in ET' };
    }
  }

  const day = now.getUTCDay();
  const hour = now.getUTCHours();
  const open = !(day === 6 || (day === 5 && hour >= 22) || (day === 0 && hour < 22));
  return { open, label: open ? 'Market open' : 'Market closed' };
}

function performanceFromCandles() {
  if (!state.candles.length) return {};
  const toMs = (value) => (value > 1e12 ? value : value * 1000);
  const points = state.candles.map((candle) => [toMs(candle[0]), candle[4]]);
  const last = points[points.length - 1][1];
  const lastMs = points[points.length - 1][0];
  const day = 86400000;
  const baseAt = (cutoff) => {
    let base = null;
    for (const [time, close] of points) {
      if (time <= cutoff) base = close;
      else break;
    }
    return base;
  };
  const change = (cutoff) => {
    const base = baseAt(cutoff);
    return base ? (last / base - 1) * 100 : null;
  };
  const year = new Date(lastMs).getUTCFullYear();
  return {
    '1W': change(lastMs - 7 * day),
    '1M': change(lastMs - 30 * day),
    '3M': change(lastMs - 91 * day),
    '6M': change(lastMs - 182 * day),
    YTD: change(Date.UTC(year, 0, 1)),
    '1Y': change(lastMs - 365 * day),
  };
}

function fmtPerf(value) {
  if (!Number.isFinite(value)) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function renderDetails() {
  if (!$('detail-symbol')) return;
  const instrument = state.instrument || {};
  const symbol = state.symbol;
  $('detail-symbol').textContent = symbol;
  $('detail-name').textContent = state.name || instrument.name || symbol;
  $('detail-type').textContent = instrument.type || 'Instrument';
  $('detail-avatar').textContent = symbol.replace(/[^A-Z0-9]/g, '').slice(0, 3) || symbol.slice(0, 3);

  const status = marketStatus();
  const badge = $('detail-badge');
  badge.textContent = status.label;
  badge.classList.toggle('open', status.open);

  const last = state.candles[state.candles.length - 1];
  const previous = state.candles[state.candles.length - 2];
  const overview = state.overview?.symbol === symbol ? state.overview : null;
  const stats = [];
  if (last) {
    stats.push(['Open', fmtNumber(last[1])]);
    stats.push(['High', fmtNumber(last[2])]);
    stats.push(['Low', fmtNumber(last[3])]);
    stats.push([
      'Prev close',
      Number.isFinite(state.livePrevClose)
        ? fmtNumber(state.livePrevClose)
        : overview
          ? fmtNumber(overview.previousClose)
          : previous
            ? fmtNumber(previous[4])
            : '—',
    ]);
    stats.push(['Volume', formatCompact(last[5])]);
  }
  if (overview) {
    stats.push(['52 wk high', fmtNumber(overview.high52)]);
    stats.push(['52 wk low', fmtNumber(overview.low52)]);
    stats.push(['Avg vol 30D', formatCompact(overview.avgVolume30)]);
  }
  $('detail-stats').innerHTML = stats
    .map(
      ([label, value]) =>
        `<div class="tv-stat"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`,
    )
    .join('');

  const performance = overview?.performance || performanceFromCandles();
  const performanceOrder = ['1W', '1M', '3M', '6M', 'YTD', '1Y'];
  $('detail-performance').innerHTML = performanceOrder
    .map((label) => [label, performance[label]])
    .map(([label, value]) => {
      const dir = Number.isFinite(value) ? (value >= 0 ? 'up' : 'down') : '';
      return `<div class="tv-perf-item ${dir}"><b>${escapeHtml(label)}</b><span>${fmtPerf(value)}</span></div>`;
    })
    .join('');

  const summary = state.lastSummary;
  if (summary) {
    const bias = summary.bias || 'neutral';
    $('detail-technicals').innerHTML = `
      <div class="tv-signal-note">${summary.buys} buy · ${summary.sells} sell · ${summary.neutrals} neutral</div>
      <span class="tv-tech-chip ${bias}">${escapeHtml(summary.label)}</span>
      <button class="tv-tech-link" type="button" data-tech-tab="summary">More</button>`;
  } else {
    $('detail-technicals').innerHTML = '<span class="tv-tech-empty">Load data to run technicals.</span>';
  }
}

function updateClock() {
  const timezone = state.settings.timezone || state.dataMeta?.timezone || 'UTC';
  let time = '—';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const get = (name) => parts.find((part) => part.type === name)?.value || '';
    time = `${get('hour')}:${get('minute')}:${get('second')}`;
  } catch {
    time = new Date().toISOString().slice(11, 19);
  }
  $('tv-clock').textContent = time;
  const tzLabel = state.settings.timezone
    ? timezone.split('/').pop().replace(/_/g, ' ')
    : `${(state.dataMeta?.timezone || 'UTC').split('/').pop().replace(/_/g, ' ')}`;
  $('tv-tz').textContent = tzLabel;
  const tzButton = $('tz-btn');
  if (tzButton) tzButton.title = `Timezone: ${timezone} — click to change`;
}

/* ------------------------------------------------------------------ alerts */

function renderAlerts() {
  const list = $('alert-list');
  if (!list) return;
  list.innerHTML = '';
  if (!state.alerts.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No alerts yet. Create one with the Alert button.';
    list.appendChild(empty);
    return;
  }
  for (const alert of state.alerts) {
    const row = document.createElement('li');
    row.className = `alert-row${alert.triggered ? ' triggered' : ''}`;

    const main = document.createElement('div');
    main.className = 'alert-row-main';
    const title = document.createElement('strong');
    title.textContent = `${alert.symbol} ${alert.direction === 'above' ? '≥' : '≤'} ${fmtNumber(alert.price)}`;
    const meta = document.createElement('span');
    meta.textContent = alert.triggered ? 'Triggered' : 'Watching for a cross while this page is open';
    main.append(title, meta);

    const stateChip = document.createElement('span');
    stateChip.className = `alert-state${alert.triggered ? ' on' : ''}`;
    stateChip.textContent = alert.triggered ? 'Done' : 'Live';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-btn';
    remove.title = 'Delete alert';
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      state.alerts = state.alerts.filter((item) => item.id !== alert.id);
      saveWorkspace();
      renderAlerts();
    });

    row.append(main, stateChip, remove);
    list.appendChild(row);
  }
}

function openAlertModal() {
  const overlay = $('alert-modal');
  overlay.hidden = false;
  $('alert-symbol').textContent = state.symbol;
  const last = state.candles[state.candles.length - 1];
  $('alert-price').value = last ? Number(last[4].toFixed(chart.precision)) : '';
  $('alert-price').focus();
  $('alert-price').select();
}

function closeAlertModal() {
  $('alert-modal').hidden = true;
}

function createAlert() {
  const price = Number($('alert-price').value);
  if (!Number.isFinite(price) || price <= 0) {
    $('alert-price').focus();
    return;
  }
  state.alerts.unshift({
    id: uid(),
    symbol: state.symbol,
    price,
    direction: $('alert-direction').value === 'below' ? 'below' : 'above',
    triggered: false,
    createdAt: Date.now(),
  });
  state.alerts = state.alerts.slice(0, 30);
  saveWorkspace();
  closeAlertModal();
  renderAlerts();
  selectTab('alerts');
  try {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  } catch {
    /* notifications are optional */
  }
}

function checkAlerts() {
  const last = state.candles[state.candles.length - 1];
  if (!last) return;
  const price = last[4];
  let fired = null;
  for (const alert of state.alerts) {
    if (alert.symbol !== state.symbol || alert.triggered) continue;
    const hit = alert.direction === 'above' ? price >= alert.price : price <= alert.price;
    if (hit) {
      alert.triggered = true;
      fired = fired || alert;
    }
  }
  if (!fired) return;
  saveWorkspace();
  renderAlerts();
  const text = `Alert: ${fired.symbol} ${fired.direction === 'above' ? 'crossed above' : 'crossed below'} ${fmtNumber(fired.price)}`;
  showMessage(text);
  setTimeout(() => {
    if ($('chart-message').textContent === text) hideMessage();
  }, 6000);
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('PyView alert', { body: text });
    }
  } catch {
    /* notifications are optional */
  }
}

/* ------------------------------------------------------------------ replay */

function applyReplayFrame() {
  const replay = state.replay;
  if (!replay) return;
  state.candles = replay.full.slice(0, replay.index + 1);
  chart.setData(
    state.candles,
    {
      ...replay.meta,
      intervalLabel: intervalLabel(),
      name: state.name,
      exchange: state.instrument?.exchange || '',
      type: state.instrument?.type || '',
    },
    { preserveView: false },
  );
  chart.setDrawings(drawingsForCurrent());
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  $('replay-label').textContent = `Replay ${replay.index + 1}/${replay.full.length}`;
  $('replay-play').textContent = replay.playing ? '⏸' : '▶';
  setStatus(`Replay · ${intervalLabel()} · ${replay.index + 1}/${replay.full.length} bars`);
}

function startReplay() {
  if (state.candles.length < 30) {
    showMessage('Load more bars before starting a replay.');
    return;
  }
  state.replay = {
    full: state.candles.slice(),
    meta: state.dataMeta,
    index: Math.max(20, Math.floor(state.candles.length * 0.55)),
    playing: false,
    timer: null,
  };
  $('replay-bar').hidden = false;
  applyReplayFrame();
}

function endReplay(restore = true) {
  const replay = state.replay;
  if (!replay) return;
  clearInterval(replay.timer);
  state.replay = null;
  $('replay-bar').hidden = true;
  $('replay-btn').classList.remove('active');
  if (!restore) return;
  state.candles = replay.full;
  state.dataMeta = replay.meta;
  chart.setData(
    replay.full,
    {
      ...replay.meta,
      intervalLabel: intervalLabel(),
      name: state.name,
      exchange: state.instrument?.exchange || '',
      type: state.instrument?.type || '',
    },
    { preserveView: false },
  );
  chart.setDrawings(drawingsForCurrent());
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  setStatus(`${replay.full.length} bars · ${intervalLabel()} · ${rangeLabel()}`);
}

function toggleReplayPlay() {
  const replay = state.replay;
  if (!replay) return;
  if (replay.playing) {
    clearInterval(replay.timer);
    replay.playing = false;
    applyReplayFrame();
    return;
  }
  if (replay.index >= replay.full.length - 1) return;
  replay.playing = true;
  replay.timer = setInterval(() => {
    if (!state.replay) return;
    if (replay.index < replay.full.length - 1) {
      replay.index += 1;
      applyReplayFrame();
    } else {
      clearInterval(replay.timer);
      replay.playing = false;
      applyReplayFrame();
    }
  }, 650);
  applyReplayFrame();
}

function stepReplay() {
  const replay = state.replay;
  if (!replay || replay.index >= replay.full.length - 1) return;
  replay.index += 1;
  applyReplayFrame();
}

/* ------------------------------------------------------------ undo / redo */

function updateHistoryButtons() {
  $('undo-btn').disabled = !state.undoStack.length;
  $('redo-btn').disabled = !state.redoStack.length;
}

function restoreDrawingBucket(key, list) {
  state.applyingHistory = true;
  if (Array.isArray(list) && list.length) state.drawings[key] = list;
  else delete state.drawings[key];
  state.applyingHistory = false;
  if (key === drawingKey() || key === sharedDrawingKey()) syncChartDrawings();
  saveDrawings();
  updateHistoryButtons();
}

function undoDrawing() {
  const entry = state.undoStack.pop();
  if (!entry) return;
  state.redoStack.push({ key: entry.key, list: state.drawings[entry.key] || [] });
  restoreDrawingBucket(entry.key, entry.list);
}

function redoDrawing() {
  const entry = state.redoStack.pop();
  if (!entry) return;
  state.undoStack.push({ key: entry.key, list: state.drawings[entry.key] || [] });
  restoreDrawingBucket(entry.key, entry.list);
}

/* ---------------------------------------------------------------- toolbar */

function renderIntervals() {
  const container = $('interval-buttons');
  container.innerHTML = '';
  const favourites = new Set(state.settings.favouriteIntervals || []);
  for (const interval of state.meta?.intervals || []) {
    const row = document.createElement('div');
    row.className = 'menu-row';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `seg${interval.id === state.interval ? ' active' : ''}`;
    button.textContent = interval.label;
    button.addEventListener('click', () => selectInterval(interval.id));
    const star = document.createElement('button');
    star.type = 'button';
    star.className = `fav-star${favourites.has(interval.id) ? ' active' : ''}`;
    star.textContent = favourites.has(interval.id) ? '★' : '☆';
    star.title = favourites.has(interval.id) ? 'Remove from favourites' : 'Pin to the top bar';
    star.setAttribute('aria-label', `${star.title}: ${interval.label}`);
    star.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavouriteInterval(interval.id);
    });
    row.append(button, star);
    container.appendChild(row);
  }
  renderTimeframes();
  $('interval-label').textContent = intervalLabel();
  syncChartTypeUi();
}

function renderTimeframes() {
  const bar = $('timeframe-bar');
  if (!bar) return;
  const intervals = state.meta?.intervals || [];
  const chosen = (state.settings.favouriteIntervals || []).filter((id) =>
    intervals.some((interval) => interval.id === id),
  );
  bar.innerHTML = '';
  for (const id of chosen) {
    const interval = intervals.find((item) => item.id === id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `timeframe-chip${id === state.interval ? ' active' : ''}`;
    button.textContent = interval.label;
    button.title = `${interval.label} bars`;
    button.addEventListener('click', () => selectInterval(id));
    bar.appendChild(button);
  }
}

function toggleFavouriteInterval(id) {
  const list = state.settings.favouriteIntervals || [];
  const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  if (!next.length) return;
  state.settings.favouriteIntervals = next;
  saveWorkspace();
  renderIntervals();
}

function syncChartTypeUi() {
  $('charttype-label').textContent = CHART_TYPE_LABELS[state.settings.chartType] || 'Candles';
  for (const button of document.querySelectorAll('#charttype-menu [data-charttype]')) {
    button.classList.toggle('active', button.dataset.charttype === state.settings.chartType);
  }
}

function renderRanges() {
  const spec = state.meta?.intervals.find((item) => item.id === state.interval);
  const container = $('range-buttons');
  container.innerHTML = '';
  for (const range of spec?.ranges || []) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `seg${range.id === state.range ? ' active' : ''}`;
    button.textContent = range.label;
    button.addEventListener('click', () => selectRange(range.id));
    container.appendChild(button);
  }
}

function preferredRange(spec) {
  for (const candidate of RANGE_PREFERENCE) {
    if (spec.ranges.some((range) => range.id === candidate)) return candidate;
  }
  return spec.ranges[spec.ranges.length - 1]?.id;
}

function selectInterval(id) {
  $('interval-menu').hidden = true;
  if (state.interval === id) return;
  const spec = state.meta?.intervals.find((item) => item.id === id);
  if (!spec) return;
  if (state.replay) endReplay(false);
  state.interval = id;
  // Second charts have no historical vendor feed: they are drawn from the live
  // tape, so the live toggle switches itself on when one is picked.
  if (SECOND_INTERVALS.has(id) && !state.settings.live) state.settings.live = true;
  if (!spec.ranges.some((range) => range.id === state.range)) {
    state.range = preferredRange(spec);
  }
  renderIntervals();
  renderRanges();
  saveWorkspace();
  setupLive();
  loadData();
}

function selectRange(id) {
  if (state.range === id) return;
  if (state.replay) endReplay(false);
  state.range = id;
  renderRanges();
  saveWorkspace();
  loadData();
}

/* ------------------------------------------------------------- indicators */

function createVolumeIndicator() {
  const definition = BUILTIN_INDICATORS.find((item) => item.id === VOLUME_INDICATOR_ID);
  return {
    id: VOLUME_INDICATOR_ID,
    sourceId: VOLUME_INDICATOR_ID,
    name: definition?.name || 'Volume',
    pane: definition?.pane || 'separate',
    code: definition?.code || '',
    allowEmpty: true,
    inputs: {},
    hidden: false,
  };
}

function recomputeIndicators() {
  state.errors = new Map();
  state.results = [];
  // Volume has its own chart strip, but it is enabled and persisted exactly
  // like the other indicators (add / hide / remove from the list).
  const volume = state.active.find((item) => item.id === VOLUME_INDICATOR_ID);
  chart.setVolumeVisible(Boolean(volume && !volume.hidden));
  if (!state.candles.length) {
    chart.setIndicators([]);
    renderActiveList();
    renderObjectList();
    return;
  }
  const data = candleColumns(state.candles);
  const visible = [];
  for (const definition of state.active) {
    if (definition.id === VOLUME_INDICATOR_ID) continue;
    const source = BUILTIN_INDICATORS.find(
      (item) => item.id === (definition.sourceId || definition.id),
    );
    const result = runIndicator(
      { ...definition, allowEmpty: definition.allowEmpty ?? source?.allowEmpty },
      data,
      definition.inputs || {},
      { meta: state.dataMeta || {}, precision: chart.precision },
    );
    result.id = definition.id;
    applyIndicatorStyles(result, definition.styles);
    state.results.push(result);
    if (!result.ok) {
      state.errors.set(definition.id, result.error);
      continue;
    }
    if (!definition.hidden) visible.push(result);
  }
  chart.setIndicators(visible);
  renderActiveList();
  renderObjectList();
}

function addIndicator(definition) {
  if (state.active.some((item) => item.id === definition.id)) return;
  state.active.push({
    id: definition.id,
    sourceId: definition.sourceId || definition.id,
    name: definition.name,
    pane: definition.pane,
    code: definition.code,
    allowEmpty: definition.allowEmpty,
    inputs: {},
    hidden: false,
  });
  saveWorkspace();
  recomputeIndicators();
  renderLibrary();
  selectTab('indicators');
}

function removeIndicator(id) {
  state.active = state.active.filter((item) => item.id !== id);
  state.expanded.delete(id);
  if (indicatorModalId === id) closeIndicatorSettings();
  saveWorkspace();
  recomputeIndicators();
  renderLibrary();
}

function toggleIndicator(id) {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  definition.hidden = !definition.hidden;
  saveWorkspace();
  recomputeIndicators();
}

function setIndicatorInput(id, label, value, type = 'number') {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  definition.inputs = definition.inputs || {};
  if (type === 'bool') definition.inputs[label] = Boolean(value);
  else if (type === 'string') definition.inputs[label] = String(value);
  else if (value === '' || !Number.isFinite(Number(value))) delete definition.inputs[label];
  else definition.inputs[label] = Number(value);
  saveWorkspace();
  recomputeIndicators();
}

/* ---------------------------------------------------- indicator settings */

// Clicking an indicator in the chart legend opens this dialog, mirroring the
// TradingView "Settings" panel for a single study.
let indicatorModalId = null;

function indicatorInputSchema(id) {
  const result = state.results.find((item) => item.id === id);
  if (result?.ok && result.inputs?.length) return result.inputs;
  const definition = state.active.find((item) => item.id === id);
  if (!definition || !state.candles.length) return [];
  const probe = runIndicator(
    { ...definition, allowEmpty: true },
    candleColumns(state.candles),
    definition.inputs || {},
    { meta: state.dataMeta || {}, precision: chart.precision },
  );
  return probe.ok ? probe.inputs : [];
}

function renderIndicatorModal() {
  const body = $('indicator-modal-body');
  body.innerHTML = '';
  const definition = state.active.find((item) => item.id === indicatorModalId);
  if (!definition) return;
  $('indicator-modal-title').textContent = definition.name;
  const schema = indicatorInputSchema(definition.id);
  const result = state.results.find((item) => item.id === definition.id);
  if (!schema.length) {
    const note = document.createElement('p');
    note.className = 'panel-note';
    note.textContent = 'This indicator has no editable inputs.';
    body.appendChild(note);
  }
  const grid = document.createElement('div');
  grid.className = 'indicator-modal-grid';
  for (const field of schema) {
    const row = document.createElement('label');
    row.className = 'indicator-modal-field';
    const caption = document.createElement('span');
    caption.textContent = field.label;
    const stored = definition.inputs?.[field.label];
    if (field.type === 'bool') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(stored ?? field.default);
      input.addEventListener('change', () => {
        setIndicatorInput(definition.id, field.label, input.checked, 'bool');
        renderIndicatorModal();
      });
      row.classList.add('switch-row');
      row.append(caption, input);
    } else {
      const input = document.createElement('input');
      input.type = field.type === 'string' ? 'text' : 'number';
      if (input.type === 'number') input.step = 'any';
      input.value = stored ?? field.default ?? '';
      const commit = () => {
        setIndicatorInput(definition.id, field.label, input.value, field.type);
        renderIndicatorModal();
      };
      input.addEventListener('change', commit);
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') commit();
      });
      row.append(caption, input);
    }
    grid.appendChild(row);
  }
  if (schema.length) body.appendChild(grid);
  renderIndicatorStyleRows(body, definition, result);
  const hint = document.createElement('p');
  hint.className = 'panel-note';
  hint.textContent = 'Changes apply to the chart immediately and are saved with the workspace.';
  body.appendChild(hint);
}

function indicatorStyles(definition) {
  return definition?.styles && typeof definition.styles === 'object' ? definition.styles : {};
}

/** Apply per-plot colour and width overrides to a computed indicator result. */
function applyIndicatorStyles(result, styles) {
  if (!result?.ok || !styles) return result;
  for (const plot of result.plots || []) {
    const style = styles[plot.title];
    if (!style || typeof style !== 'object') continue;
    if (plot.type === 'histogram') {
      if (isHexColor(style.colorUp)) plot.colorUp = style.colorUp;
      if (isHexColor(style.colorDown)) plot.colorDown = style.colorDown;
    } else if (isHexColor(style.color)) {
      plot.color = style.color;
    }
    const width = Number(style.width);
    if (Number.isFinite(width)) plot.width = Math.min(Math.max(width, 0.5), 8);
  }
  // Studies that paint boxes, segments or level lines instead of plots (the
  // LuxAlgo price-action family) get one colour and width for those outputs.
  const global = styles['*'];
  if (global && typeof global === 'object') {
    const colour = isHexColor(global.color) ? global.color : null;
    const rawWidth = Number(global.width);
    const width = Number.isFinite(rawWidth) ? Math.min(Math.max(rawWidth, 0.5), 8) : null;
    for (const box of result.boxes || []) {
      if (colour) {
        box.color = colour;
        if (box.border) box.border = colour;
      }
      if (width != null) box.borderWidth = width;
    }
    for (const line of result.lines || []) {
      if (colour) line.color = colour;
      if (width != null) line.width = width;
    }
    for (const level of result.levels || []) {
      if (colour) level.color = colour;
    }
  }
  return result;
}

function setIndicatorPlotStyle(id, title, key, value) {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  const styles = { ...indicatorStyles(definition) };
  const style = { ...(styles[title] || {}) };
  if (key === 'width') {
    const width = Number(value);
    if (!Number.isFinite(width)) return;
    style.width = Math.min(Math.max(width, 0.5), 8);
  } else if (isHexColor(value)) {
    style[key] = value;
  } else {
    return;
  }
  styles[title] = style;
  definition.styles = styles;
  saveWorkspace();
  recomputeIndicators();
  renderIndicatorModal();
}

// One colour and width row per plot, so every study line and histogram can be
// restyled without editing its script.
function renderIndicatorStyleRows(body, definition, result) {
  if (!result?.ok) return;
  const plots = Array.isArray(result.plots) ? result.plots : [];
  const boxes = Array.isArray(result.boxes) ? result.boxes : [];
  const lines = Array.isArray(result.lines) ? result.lines : [];
  const levels = Array.isArray(result.levels) ? result.levels : [];
  if (!plots.length && !boxes.length && !lines.length && !levels.length) return;
  const heading = document.createElement('div');
  heading.className = 'indicator-style-head';
  heading.textContent = plots.length ? 'Plots' : 'Lines & boxes';
  body.appendChild(heading);
  const grid = document.createElement('div');
  grid.className = 'indicator-modal-grid';
  const styles = indicatorStyles(definition);
  const addRow = (label, control) => {
    const row = document.createElement('label');
    row.className = 'indicator-modal-field';
    const caption = document.createElement('span');
    caption.textContent = label;
    row.append(caption, control);
    grid.appendChild(row);
  };
  const addColorRow = (title, label, key, value) => {
    const input = document.createElement('input');
    input.type = 'color';
    input.value = isHexColor(value) ? value : '#4c9aff';
    input.addEventListener('change', () =>
      setIndicatorPlotStyle(definition.id, title, key, input.value),
    );
    addRow(label, input);
  };
  const addWidthRow = (title, label, value) => {
    const input = document.createElement('input');
    input.type = 'number';
    input.step = '0.1';
    input.min = '0.5';
    input.max = '8';
    input.value = String(value);
    input.addEventListener('change', () =>
      setIndicatorPlotStyle(definition.id, title, 'width', input.value),
    );
    addRow(label, input);
  };
  for (const plot of plots) {
    const style = styles[plot.title] || {};
    if (plot.type === 'histogram') {
      addColorRow(plot.title, `${plot.title} up`, 'colorUp', style.colorUp || plot.colorUp);
      addColorRow(plot.title, `${plot.title} down`, 'colorDown', style.colorDown || plot.colorDown);
      continue;
    }
    addColorRow(plot.title, plot.title, 'color', style.color || plot.color);
    addWidthRow(plot.title, `${plot.title} width`, style.width ?? plot.width ?? 1.5);
  }
  if (!plots.length) {
    const style = styles['*'] || {};
    const base = boxes[0] || levels[0] || lines[0] || {};
    addColorRow('*', 'Color', 'color', style.color || base.color);
    addWidthRow('*', 'Line width', style.width ?? lines[0]?.width ?? boxes[0]?.borderWidth ?? 1);
  }
  body.appendChild(grid);
}

function openIndicatorSettings(id) {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  indicatorModalId = id;
  $('indicator-modal-visible').checked = !definition.hidden;
  renderIndicatorModal();
  $('indicator-modal').hidden = false;
}

function closeIndicatorSettings() {
  indicatorModalId = null;
  $('indicator-modal').hidden = true;
}

/* ----------------------------------------------------- drawing settings */

// Tapping a position on the chart opens this dialog, the TradingView object
// settings equivalent for entry, target, stop and account size.
let drawingModalId = null;

const POSITION_LEVEL_FIELDS = [
  { key: 'entry', label: 'Entry price' },
  { key: 'target', label: 'Profit level' },
  { key: 'stop', label: 'Stop level' },
];

const POSITION_SETTING_FIELDS = [
  { key: 'accountSize', label: 'Account size', digits: 2 },
  { key: 'riskPercent', label: 'Risk %', digits: 2 },
  { key: 'lotSize', label: 'Lot size', digits: 4 },
  { key: 'leverage', label: 'Leverage', digits: 2 },
  { key: 'qtyPrecision', label: 'QTY precision', digits: 0 },
];

function drawingLabel(drawing) {
  if (!drawing) return 'Object';
  if (drawing.type === 'longpos') return 'Long position';
  if (drawing.type === 'shortpos') return 'Short position';
  if (drawing.type === 'frvp') return 'Fixed range volume profile';
  if (drawing.type === 'hline') return 'Horizontal line';
  if (drawing.type === 'trendline') return 'Trend line';
  if (drawing.type === 'rect') return 'Rectangle';
  if (drawing.type === 'fib') return 'Fib retracement';
  if (drawing.type === 'measure') return 'Measure';
  return 'Drawing';
}

function renderDrawingModal() {
  const body = $('drawing-modal-body');
  const drawing = drawingModalId ? chart.getDrawing(drawingModalId) : null;
  body.innerHTML = '';
  if (!drawing) return;
  $('drawing-modal-title').textContent = drawingLabel(drawing);
  const isPosition = drawing.type === 'longpos' || drawing.type === 'shortpos';
  const levels = isPosition ? chart.positionLevels(drawing) : null;
  const positionSettings = isPosition ? chart.positionSettings(drawing) : null;
  const stored = drawing.settings || {};
  const grid = document.createElement('div');
  grid.className = 'indicator-modal-grid';
  const commit = (patch) => {
    chart.updateDrawing(drawing.id, patch);
    renderDrawingModal();
  };
  const appendRow = (caption, control, className = 'indicator-modal-field') => {
    const row = document.createElement('label');
    row.className = className;
    const label = document.createElement('span');
    label.textContent = caption;
    row.append(label, control);
    grid.appendChild(row);
  };
  const addField = (label, value, step, onCommit) => {
    const input = document.createElement('input');
    input.type = 'number';
    input.step = step;
    input.value = value;
    input.addEventListener('change', () => onCommit(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') onCommit(input.value);
    });
    appendRow(label, input);
  };
  const addText = (label, value, onCommit) => {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    input.addEventListener('change', () => onCommit(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') onCommit(input.value);
    });
    appendRow(label, input);
  };
  const addCheck = (label, checked, onCommit) => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => onCommit(input.checked));
    appendRow(label, input, 'indicator-modal-field switch-row');
  };
  const addSelect = (label, value, options, onCommit) => {
    const select = document.createElement('select');
    for (const [id, text] of options) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = text;
      select.appendChild(option);
    }
    select.value = value;
    select.addEventListener('change', () => onCommit(select.value));
    appendRow(label, select);
  };
  const addColor = (label, value, onCommit) => {
    const input = document.createElement('input');
    input.type = 'color';
    input.value = value;
    input.addEventListener('change', () => onCommit(input.value));
    appendRow(label, input, 'indicator-modal-field color-field');
  };
  if (isPosition && levels && positionSettings) {
    const digits = Number.isFinite(chart.precision) ? chart.precision : 5;
    for (const field of POSITION_LEVEL_FIELDS) {
      const value = levels[field.key];
      addField(field.label, Number.isFinite(value) ? value.toFixed(digits) : '', 'any', (next) =>
        commit({ levels: { [field.key]: Number(next) } }),
      );
    }
    for (const field of POSITION_SETTING_FIELDS) {
      addField(field.label, String(positionSettings[field.key] ?? ''), String(1 / 10 ** field.digits), (value) =>
        commit({ settings: { [field.key]: Number(value) } }),
      );
    }
    // Position colours and line properties are per-object, exactly like the
    // line drawings, so a long or short trade can be restyled on its own.
    addColor('Profit color', stored.profitColor || state.settings.upColor, (value) =>
      commit({ settings: { profitColor: value } }),
    );
    addColor('Loss color', stored.lossColor || state.settings.downColor, (value) =>
      commit({ settings: { lossColor: value } }),
    );
    addColor('Entry line color', stored.entryColor || '#dfe4ee', (value) =>
      commit({ settings: { entryColor: value } }),
    );
    addField('Line width', String(stored.lineWidth ?? 1), '0.1', (value) =>
      commit({ settings: { lineWidth: Math.max(0.5, Math.min(8, Number(value) || 1)) } }),
    );
    addCheck('Show labels', stored.showLabels !== false, (checked) =>
      commit({ settings: { showLabels: checked } }),
    );
    const metrics = chart.positionMetrics(drawing);
    if (metrics) {
      const note = document.createElement('p');
      note.className = 'panel-note';
      note.textContent = `Qty ${metrics.qty.toFixed(metrics.settings.qtyPrecision)} · risk/reward 1:${metrics.rr.toFixed(2)} · target ${metrics.pnlAt(metrics.levels.target) >= 0 ? '+' : ''}${metrics.pnlAt(metrics.levels.target).toFixed(2)}`;
      body.appendChild(grid);
      body.appendChild(note);
      return;
    }
  }
  if (drawing.type === 'frvp') {
    const settings = chart.frvpSettings(drawing);
    addField('Rows', String(settings.rows), '1', (next) =>
      commit({ settings: { rows: Math.max(4, Math.min(200, Number(next) || 24)) } }),
    );
    addField('Value area %', String(settings.valueArea), '1', (next) =>
      commit({ settings: { valueArea: Math.max(10, Math.min(95, Number(next) || 70)) } }),
    );
    addSelect('Placement', settings.placement === 'left' ? 'left' : 'right', [
      ['right', 'Right'],
      ['left', 'Left'],
    ], (value) => commit({ settings: { placement: value } }));
    addField('Width %', String(settings.width), '1', (next) =>
      commit({ settings: { width: Math.max(5, Math.min(100, Number(next) || 100)) } }),
    );
    addCheck('Show POC', settings.showPoc !== false, (checked) =>
      commit({ settings: { showPoc: checked } }),
    );
    addCheck('Show value area', settings.showValueArea !== false, (checked) =>
      commit({ settings: { showValueArea: checked } }),
    );
    addCheck('Show level labels', settings.showLabels !== false, (checked) =>
      commit({ settings: { showLabels: checked } }),
    );
    addCheck('Show traded volume', settings.showValues === true, (checked) =>
      commit({ settings: { showValues: checked } }),
    );
    addColor('Profile color', settings.profileColor, (value) =>
      commit({ settings: { profileColor: value } }),
    );
    addColor('POC color', settings.pocColor, (value) => commit({ settings: { pocColor: value } }));
    addColor('Value area color', settings.vaColor, (value) => commit({ settings: { vaColor: value } }));
    body.appendChild(grid);
    const profile = chart.volumeProfile(drawing);
    if (profile) {
      const note = document.createElement('p');
      note.className = 'panel-note';
      note.textContent = `POC ${profile.pocPrice.toFixed(chart.precision)} · VAH ${profile.vah.toFixed(chart.precision)} · VAL ${profile.val.toFixed(chart.precision)} · ${Math.round(profile.total).toLocaleString('en-US')} traded`;
      body.appendChild(note);
    }
    const frvpHint = document.createElement('p');
    frvpHint.className = 'panel-note';
    frvpHint.textContent = 'Drag the left or right edge on the chart to change the profiled range; drag the body to move it.';
    body.appendChild(frvpHint);
    return;
  }
  if (!isPosition) {
    // Every drawing exposes the same line style controls, so lines, boxes and
    // Fibonacci objects can all be restyled from the object dialog.
    addColor('Color', stored.color || '#f0b90b', (value) => commit({ settings: { color: value } }));
    addField('Line width', String(stored.lineWidth ?? 1.4), '0.1', (value) =>
      commit({ settings: { lineWidth: Math.max(0.5, Math.min(8, Number(value) || 1.4)) } }),
    );
    addSelect('Line style', stored.lineStyle || 'solid', [
      ['solid', 'Solid'],
      ['dashed', 'Dashed'],
      ['dotted', 'Dotted'],
    ], (value) => commit({ settings: { lineStyle: value } }));
    const digits = Number.isFinite(chart.precision) ? chart.precision : 5;
    const start = drawing.p1 || {};
    addField('Start price', Number.isFinite(start.price) ? start.price.toFixed(digits) : '', 'any', (next) =>
      commit({ points: { p1: { price: Number(next) } } }),
    );
    addField('Start bar index', String(Math.round(Number(start.index) || 0)), '1', (next) =>
      commit({ points: { p1: { index: Number(next) } } }),
    );
    if (drawing.p2) {
      const end = drawing.p2;
      addField('End price', Number.isFinite(end.price) ? end.price.toFixed(digits) : '', 'any', (next) =>
        commit({ points: { p2: { price: Number(next) } } }),
      );
      addField('End bar index', String(Math.round(Number(end.index) || 0)), '1', (next) =>
        commit({ points: { p2: { index: Number(next) } } }),
      );
    }
  }
  if (drawing.type === 'fib') {
    addText('Levels (0–1, comma separated)', chart.fibLevels(drawing).join(', '), (value) => {
      const values = String(value)
        .split(/[,\s]+/)
        .map(Number)
        .filter((ratio) => Number.isFinite(ratio) && ratio >= 0 && ratio <= 1);
      commit({ settings: { levels: values.length ? values : null } });
    });
    addCheck('Show level prices', stored.showLabels !== false, (checked) =>
      commit({ settings: { showLabels: checked } }),
    );
  }
  body.appendChild(grid);
  const hint = document.createElement('p');
  hint.className = 'panel-note';
  hint.textContent = isPosition
    ? 'Drag the entry, target and stop lines on the chart, or type exact prices here.'
    : 'Drag an endpoint handle to stretch the drawing, drag its body to move it, or type exact prices and bar indexes here.';
  body.appendChild(hint);
}

function openDrawingSettings(id) {
  const drawing = chart.getDrawing(id);
  if (!drawing) return;
  drawingModalId = id;
  $('drawing-modal-lock').checked = Boolean(drawing.locked);
  renderDrawingModal();
  $('drawing-modal').hidden = false;
}

function closeDrawingSettings() {
  drawingModalId = null;
  $('drawing-modal').hidden = true;
}

function renderActiveList() {
  const list = $('active-list');
  const hiddenCount = state.active.filter((item) => item.hidden).length;
  $('active-count').textContent = `${state.active.length}${hiddenCount ? ` (${hiddenCount} hidden)` : ''}`;
  list.innerHTML = '';

  if (!state.active.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No indicators yet. Add one from the library.';
    list.appendChild(empty);
    return;
  }

  for (const definition of state.active) {
    const result = state.results.find((item) => item.id === definition.id);
    const error = state.errors.get(definition.id);
    const expanded = state.expanded.has(definition.id);
    const item = document.createElement('li');
    item.className = `active-item${error ? ' error' : ''}`;

    const row = document.createElement('div');
    row.className = 'active-row';

    const main = document.createElement('div');
    main.className = 'list-main';
    const name = document.createElement('span');
    name.className = 'list-name';
    name.textContent = definition.name;
    const meta = document.createElement('span');
    meta.className = 'list-meta';
    if (error) {
      meta.textContent = error;
      meta.style.color = '#ff8f8c';
    } else {
      meta.textContent = `${definition.pane === 'separate' ? 'Separate pane' : 'Price overlay'}${
        definition.hidden ? ' · hidden' : ''
      }`;
    }
    main.append(name, meta);
    main.addEventListener('click', () => {
      if (state.expanded.has(definition.id)) state.expanded.delete(definition.id);
      else state.expanded.add(definition.id);
      renderActiveList();
    });

    const controls = document.createElement('div');
    controls.className = 'active-controls';

    const visibility = document.createElement('button');
    visibility.type = 'button';
    visibility.className = `icon-btn tiny${definition.hidden ? '' : ' active'}`;
    visibility.title = definition.hidden ? 'Show indicator' : 'Hide indicator';
    visibility.textContent = definition.hidden ? '○' : '◉';
    visibility.addEventListener('click', () => toggleIndicator(definition.id));

    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = `icon-btn tiny${expanded ? ' active' : ''}`;
    settings.title = 'Indicator settings';
    settings.textContent = expanded ? '▾' : '▸';
    settings.addEventListener('click', () => {
      if (state.expanded.has(definition.id)) state.expanded.delete(definition.id);
      else state.expanded.add(definition.id);
      renderActiveList();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-btn tiny';
    remove.title = 'Remove indicator';
    remove.textContent = '×';
    remove.addEventListener('click', () => removeIndicator(definition.id));

    controls.append(visibility, settings, remove);
    row.append(main, controls);
    item.appendChild(row);

    if (expanded) {
      const grid = document.createElement('div');
      grid.className = 'active-settings';
      const inputs = result?.ok ? result.inputs : [];
      if (!inputs.length) {
        const note = document.createElement('div');
        note.className = 'active-empty-settings';
        note.textContent = 'This script has no editable inputs.';
        grid.appendChild(note);
      } else {
        for (const schema of inputs) {
          const label = document.createElement('label');
          label.className = 'indicator-input';
          const caption = document.createElement('span');
          caption.textContent = schema.label;
          const stored = definition.inputs?.[schema.label];

          if (schema.type === 'bool') {
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = Boolean(stored ?? schema.default);
            input.addEventListener('change', () =>
              setIndicatorInput(definition.id, schema.label, input.checked, 'bool'),
            );
            caption.prepend(input);
            label.appendChild(caption);
          } else if (schema.type === 'string') {
            const input = document.createElement('input');
            input.type = 'text';
            input.value = stored ?? schema.default ?? '';
            input.addEventListener('change', () =>
              setIndicatorInput(definition.id, schema.label, input.value, 'string'),
            );
            label.append(caption, input);
          } else {
            const input = document.createElement('input');
            input.type = 'number';
            input.step = 'any';
            input.value = stored ?? schema.default ?? '';
            input.addEventListener('change', () =>
              setIndicatorInput(definition.id, schema.label, input.value),
            );
            label.append(caption, input);
          }
          grid.appendChild(label);
        }
      }
      item.appendChild(grid);
    }

    list.appendChild(item);
  }
}

/* ------------------------------------------------------------ object list */

// A single place where every drawing and indicator on the chart can be
// selected, edited, duplicated, locked or removed without finding it on the
// canvas first.
function renderObjectList() {
  renderObjectIndicators();
  renderObjectDrawings();
}

function objectIconButton(text, title, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn tiny';
  button.title = title;
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
}

function renderObjectIndicators() {
  const list = $('objects-indicator-list');
  if (!list) return;
  list.innerHTML = '';
  const count = $('objects-indicator-count');
  if (count) count.textContent = String(state.active.length);
  if (!state.active.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No indicators on the chart.';
    list.appendChild(empty);
    return;
  }
  for (const definition of state.active) {
    const result = state.results.find((item) => item.id === definition.id);
    const plots = result?.ok ? result.plots?.length || 0 : 0;
    const item = document.createElement('li');
    item.className = 'list-item object-row';

    const main = document.createElement('div');
    main.className = 'list-main';
    const name = document.createElement('span');
    name.className = 'list-name';
    name.textContent = definition.name;
    const meta = document.createElement('span');
    meta.className = 'list-meta';
    meta.textContent = `${definition.pane === 'separate' ? 'Separate pane' : 'Price overlay'}${
      definition.hidden ? ' · hidden' : ''
    }${plots ? ` · ${plots} plot${plots === 1 ? '' : 's'}` : ''}`;
    main.append(name, meta);
    main.addEventListener('click', () => openIndicatorSettings(definition.id));

    const actions = document.createElement('div');
    actions.className = 'list-actions';
    actions.append(
      objectIconButton(definition.hidden ? '○' : '◉', 'Show or hide indicator', () =>
        toggleIndicator(definition.id),
      ),
      objectIconButton('⋯', 'Indicator settings', () => openIndicatorSettings(definition.id)),
      objectIconButton('×', 'Remove indicator', () => removeIndicator(definition.id)),
    );

    item.append(main, actions);
    list.appendChild(item);
  }
}

function renderObjectDrawings() {
  const list = $('objects-drawing-list');
  if (!list) return;
  list.innerHTML = '';
  const drawings = chart.getDrawings();
  const count = $('objects-drawing-count');
  if (count) count.textContent = String(drawings.length);
  if (!drawings.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No drawings on this chart.';
    list.appendChild(empty);
    return;
  }
  for (const drawing of drawings) {
    const item = document.createElement('li');
    item.className = `list-item object-row${drawing.locked ? ' locked' : ''}`;

    const main = document.createElement('div');
    main.className = 'list-main';
    const name = document.createElement('span');
    name.className = 'list-name';
    name.textContent = drawingLabel(drawing);
    const meta = document.createElement('span');
    meta.className = 'list-meta';
    meta.textContent = drawing.locked ? 'Locked · open to edit properties' : 'Tap to edit';
    main.append(name, meta);
    main.addEventListener('click', () => {
      chart.selectDrawing(drawing.id);
      openDrawingSettings(drawing.id);
    });

    const actions = document.createElement('div');
    actions.className = 'list-actions';
    actions.append(
      objectIconButton(drawing.locked ? '🔒' : '🔓', drawing.locked ? 'Unlock drawing' : 'Lock drawing', () => {
        chart.setDrawingLocked(drawing.id, !drawing.locked);
        renderObjectList();
      }),
      objectIconButton('⧉', 'Duplicate drawing', () => {
        const next = chart.duplicateDrawing(drawing.id);
        if (next) openDrawingSettings(next);
        renderObjectList();
      }),
      objectIconButton('×', 'Remove drawing', () => {
        chart.removeDrawing(drawing.id);
        renderObjectList();
      }),
    );

    item.append(main, actions);
    list.appendChild(item);
  }
}

function libraryEntries() {
  return [
    ...BUILTIN_INDICATORS.map((item) => ({ ...item, custom: false })),
    ...state.customs.map((item) => ({ ...item, custom: true })),
  ];
}

function renderLibrary() {
  const list = $('library-list');
  list.innerHTML = '';
  for (const entry of libraryEntries()) {
    const active = state.active.some((item) => item.id === entry.id);
    const item = document.createElement('li');
    item.className = 'list-item';

    const main = document.createElement('div');
    main.className = 'list-main';
    const name = document.createElement('span');
    name.className = 'list-name';
    name.textContent = entry.name;
    const meta = document.createElement('span');
    meta.className = 'list-meta';
    meta.textContent = `${entry.custom ? 'Custom script' : 'Built-in'} · ${
      entry.pane === 'separate' ? 'separate pane' : 'on price'
    }`;
    main.append(name, meta);

    const actions = document.createElement('div');
    actions.className = 'list-actions';

    if (entry.custom) {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn small ghost';
      edit.textContent = 'Edit';
      edit.addEventListener('click', () => openEditor(entry));
      actions.appendChild(edit);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-btn';
      remove.title = 'Delete script';
      remove.textContent = '×';
      remove.addEventListener('click', () => deleteCustom(entry));
      actions.appendChild(remove);
    }

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn small';
    add.textContent = active ? 'Added' : 'Add';
    add.disabled = active;
    add.addEventListener('click', () => addIndicator(entry));
    actions.appendChild(add);

    item.append(main, actions);
    list.appendChild(item);
  }
}

function deleteCustom(entry) {
  const inUse = state.active.some((item) => item.id === entry.id);
  if (inUse && !window.confirm(`"${entry.name}" is on the chart. Remove it everywhere?`)) return;
  state.customs = state.customs.filter((item) => item.id !== entry.id);
  saveCustoms();
  if (inUse) {
    state.active = state.active.filter((item) => item.id !== entry.id);
    saveWorkspace();
    recomputeIndicators();
  }
  if (state.editingId === entry.id) closeEditor();
  renderLibrary();
}

/* ----------------------------------------------------------------- editor */

function updateEditorHighlight() {
  const code = $('indicator-code').value;
  $('code-highlight').innerHTML = highlightCode(code) || ' ';
  const lineCount = code.split('\n').length;
  const numbers = [];
  for (let i = 1; i <= lineCount; i++) numbers.push(i);
  $('line-numbers').textContent = numbers.join('\n');
  syncEditorScroll();
}

function syncEditorScroll() {
  const input = $('indicator-code');
  const highlight = $('code-highlight');
  highlight.scrollTop = input.scrollTop;
  highlight.scrollLeft = input.scrollLeft;
  $('line-numbers').scrollTop = input.scrollTop;
}

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|true|false|null|new|throw|typeof|of|in|break|continue)\b)|(\b(?:candles|ta|input|plot|area|histogram|levels|hline|indicator|marker)\b)|(\b(?:sma|ema|wma|rma|rsi|stdev|bbands|macd|atr|adx|obv|highest|lowest|donchian|supertrend|vwap|stochastic|roc|change|crossover|crossunder|add|subtract|multiply|scale|last)\b)/g;

function highlightCode(code) {
  let html = '';
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match;
  while ((match = TOKEN_RE.exec(code))) {
    html += escapeHtml(code.slice(lastIndex, match.index));
    const kind = match[1]
      ? 'tok-com'
      : match[2]
        ? 'tok-str'
        : match[3]
          ? 'tok-num'
          : match[4]
            ? 'tok-kw'
            : match[5]
              ? 'tok-api'
              : 'tok-fn';
    html += `<span class="${kind}">${escapeHtml(match[0])}</span>`;
    lastIndex = match.index + match[0].length;
  }
  html += escapeHtml(code.slice(lastIndex));
  return html;
}

function openEditor(definition = null) {
  state.editingId = definition?.id ?? null;
  $('editor').classList.add('open');
  $('editor-title').textContent = definition ? 'Edit script' : 'New script';
  $('indicator-name').value = definition?.name ?? 'My indicator';
  $('indicator-pane').value = definition?.pane === 'separate' ? 'separate' : 'overlay';
  $('indicator-code').value = definition?.code ?? INDICATOR_TEMPLATE;
  $('editor-error').hidden = true;
  updateEditorHighlight();
  $('editor').scrollIntoView({ block: 'nearest' });
}

function closeEditor() {
  state.editingId = null;
  $('editor').classList.remove('open');
  $('editor-error').hidden = true;
}

function editorDefinition() {
  return {
    id: state.editingId || `custom:${uid()}`,
    name: ($('indicator-name').value || 'Untitled indicator').trim(),
    pane: $('indicator-pane').value === 'separate' ? 'separate' : 'overlay',
    code: $('indicator-code').value,
    inputs: {},
  };
}

function showEditorError(message) {
  const element = $('editor-error');
  element.hidden = false;
  element.textContent = message;
}

function applyEditor(saveToLibrary) {
  if (!state.candles.length) {
    showEditorError('Load chart data before running an indicator.');
    return;
  }
  const definition = editorDefinition();
  const result = runIndicator(definition, candleColumns(state.candles), definition.inputs || {}, {
    meta: state.dataMeta || {},
    precision: chart.precision,
  });
  if (!result.ok) {
    showEditorError(result.error);
    return;
  }
  $('editor-error').hidden = true;

  if (saveToLibrary) {
    const existing = state.customs.find((item) => item.id === definition.id);
    const payload = {
      id: definition.id,
      name: definition.name,
      pane: definition.pane,
      code: definition.code,
    };
    if (existing) Object.assign(existing, payload);
    else state.customs.push(payload);
    state.editingId = definition.id;
    saveCustoms();
    renderLibrary();
  } else if (!state.editingId) {
    state.editingId = definition.id;
  }

  const index = state.active.findIndex((item) => item.id === definition.id);
  const entry = {
    id: definition.id,
    sourceId: definition.id,
    name: definition.name,
    pane: definition.pane,
    code: definition.code,
    inputs: state.active[index]?.inputs || {},
    hidden: state.active[index]?.hidden || false,
  };
  if (index >= 0) state.active[index] = entry;
  else state.active.push(entry);

  saveWorkspace();
  recomputeIndicators();
  renderLibrary();
  setStatus(`Applied "${definition.name}"`);
}

function insertSnippet(text) {
  const input = $('indicator-code');
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const before = input.value.slice(0, start);
  const after = input.value.slice(end);
  const prefix = before && !before.endsWith('\n') ? '\n' : '';
  input.value = `${before}${prefix}${text}${after}`;
  const cursor = start + prefix.length + text.length;
  input.selectionStart = input.selectionEnd = cursor;
  input.focus();
  updateEditorHighlight();
}

const SNIPPETS = {
  input: "const length = input.number('Length', 14)\n",
  plot: "plot(ta.sma(candles.close, 20), { title: 'SMA 20', color: '#f2c14e', width: 2 })\n",
  histogram: "histogram(ta.macd(candles.close).histogram, { title: 'Histogram' })\n",
  levels: 'levels([30, 70])\n',
  marker: "marker(candles.close.length - 1, { text: 'signal', color: '#26a69a', position: 'below' })\n",
};

/* ----------------------------------------------------------------- search */

const SEARCH_GROUPS = {
  currency: 'FOREX',
  forex: 'FOREX',
  commodity: 'COMMODITIES',
  futures: 'COMMODITIES',
  index: 'INDICES',
  cryptocurrency: 'CRYPTO',
  crypto: 'CRYPTO',
  equity: 'STOCKS',
  etf: 'STOCKS',
};
const GROUP_ORDER = ['FOREX', 'COMMODITIES', 'INDICES', 'CRYPTO', 'STOCKS', 'OTHER'];

function groupFor(result) {
  return SEARCH_GROUPS[String(result.type || '').toLowerCase()] || 'OTHER';
}

const SEARCH_CATEGORY_ORDER = [
  'Popular',
  'Forex',
  'Commodities',
  'Stocks',
  'NSE Kenya',
  'Indices',
  'Futures',
  'ETFs',
  'Crypto',
];
let searchCategory = 'Popular';

function openSearch() {
  const overlay = $('search-overlay');
  overlay.hidden = false;
  const input = $('symbol-input');
  input.value = '';
  input.focus();
  showCategory(searchCategory);
}

function closeSearch() {
  $('search-overlay').hidden = true;
  hideResults();
}

function setupSearch() {
  const input = $('symbol-input');
  const box = $('search-results');

  input.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    const query = input.value.trim();
    if (!query) {
      showCategory(searchCategory);
      return;
    }
    state.searchTimer = setTimeout(() => runSearch(query), 160);
  });

  input.addEventListener('focus', () => {
    if (!input.value.trim()) showCategory(searchCategory);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!state.searchResults.length) return;
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      state.searchIndex = (state.searchIndex + delta + state.searchResults.length) % state.searchResults.length;
      highlightSearchItem();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!input.value.trim() && state.searchIndex < 0) return;
      const selected = pickEnterResult();
      if (selected) chooseSymbol(selected);
      else submitTypedSymbol();
    } else if (event.key === 'Escape') {
      closeSearch();
    }
  });

  $('search-overlay').addEventListener('mousedown', (event) => {
    if (event.target === $('search-overlay')) closeSearch();
  });

  box.addEventListener('mousedown', (event) => {
    const item = event.target.closest('.search-item');
    if (!item) return;
    event.preventDefault();
    const result = state.searchResults[Number(item.dataset.index)];
    if (result) chooseSymbol(result);
  });

  // A pending debounce must not outlive the page: flush the cookie and the
  // server copy as soon as the tab is hidden.
  const flush = () => {
    if (document.visibilityState === 'hidden') persistState();
  };
  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', () => persistState());
}

function pickEnterResult() {
  if (state.searchIndex >= 0) return state.searchResults[state.searchIndex];
  const typed = $('symbol-input').value.trim().toUpperCase();
  if (!typed) return state.searchResults[0];
  const exact = state.searchResults.find((result) => {
    const symbol = String(result.symbol || '').toUpperCase();
    return symbol === typed || symbol === `${typed}=X` || symbol.replace(/=X$/, '') === typed;
  });
  return exact || state.searchResults[0];
}

function showPopular() {
  showCategory('Popular');
}

function showCategory(name) {
  searchCategory = name;
  state.searchToken += 1;
  // Prefer the server catalog when it arrives (it carries the categories),
  // but fall back to the bundled one so the picker still works offline.
  const instruments = state.meta?.instruments?.length ? state.meta.instruments : INSTRUMENTS;
  const popular = state.meta?.popular?.length ? state.meta.popular : POPULAR_INSTRUMENTS;
  state.searchResults =
    name === 'Popular'
      ? popular.map((item) => ({ ...item, type: item.type || '' }))
      : instruments.filter((item) => item.category === name);
  state.searchIndex = -1;
  renderSearchCategories();
  renderSearchResults(state.searchResults, `No ${name} symbols available.`);
}

function renderSearchCategories() {
  const box = $('search-categories');
  if (!box) return;
  const available = new Set((state.meta?.categories || []).filter(Boolean));
  const names = SEARCH_CATEGORY_ORDER.filter((name) => name === 'Popular' || available.has(name));
  for (const name of state.meta?.categories || []) {
    if (name && !names.includes(name)) names.push(name);
  }
  box.innerHTML = '';
  for (const name of names) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'search-cat';
    chip.textContent = name;
    chip.classList.toggle('active', name === searchCategory);
    chip.addEventListener('click', () => {
      $('symbol-input').value = '';
      showCategory(name);
    });
    box.appendChild(chip);
  }
}

async function runSearch(query) {
  // The built-in catalog answers immediately and stays available offline; the
  // backend search only adds instruments the catalog does not ship with.
  const local = searchInstruments(query);
  const token = ++state.searchToken;
  state.searchResults = local;
  state.searchIndex = -1;
  renderSearchResults(local, `No matches for “${query}”`);
  try {
    const payload = await fetchJSON(`/api/search?q=${encodeURIComponent(query)}`);
    if (token !== state.searchToken || $('symbol-input').value.trim() !== query) return;
    const merged = [...local];
    const seen = new Set(local.map((item) => item.symbol));
    for (const result of payload.results || []) {
      if (!result || !result.symbol || seen.has(String(result.symbol).toUpperCase())) continue;
      seen.add(String(result.symbol).toUpperCase());
      merged.push(result);
    }
    state.searchResults = merged;
    state.searchIndex = -1;
    renderSearchResults(merged, `No matches for “${query}”`);
  } catch {
    /* the catalog already answered, so a dead backend changes nothing */
  }
}

function renderSearchResults(results, emptyText) {
  const box = $('search-results');
  box.innerHTML = '';
  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = emptyText;
    box.appendChild(empty);
    box.hidden = false;
    return;
  }

  const groups = new Map();
  results.forEach((result, index) => {
    const group = groupFor(result);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ result, index });
  });

  const typed = $('symbol-input').value.trim();
  const ordered = GROUP_ORDER.filter((name) => groups.has(name));
  if (typed) {
    const firstIndex = (name) => Math.min(...groups.get(name).map((entry) => entry.index));
    ordered.sort((a, b) => firstIndex(a) - firstIndex(b));
  }

  for (const name of ordered) {
    const entries = groups.get(name);
    const header = document.createElement('div');
    header.className = 'search-group';
    header.textContent = name;
    box.appendChild(header);

    for (const { result, index } of entries) {
      const item = document.createElement('div');
      item.className = 'search-item';
      item.dataset.index = String(index);

      const symbol = document.createElement('span');
      symbol.className = 'search-symbol';
      symbol.textContent = result.symbol;
      if (String(result.symbol).toUpperCase() === state.symbol) symbol.textContent = `${result.symbol} ✓`;

      const label = document.createElement('span');
      label.className = 'search-name';
      label.textContent = result.name || '';

      const exchange = document.createElement('span');
      exchange.className = 'search-exchange';
      exchange.textContent = result.exchange || '';
      if (result.type) {
        const type = document.createElement('span');
        type.className = 'search-type';
        type.textContent = result.type;
        exchange.appendChild(type);
      }

      item.append(symbol, label, exchange);
      box.appendChild(item);
    }
  }
  box.hidden = false;
  box.scrollTop = 0;
}

function highlightSearchItem() {
  const items = [...document.querySelectorAll('.search-item')];
  items.forEach((item, index) => {
    item.classList.toggle('active', index === state.searchIndex);
    if (index === state.searchIndex) item.scrollIntoView({ block: 'nearest' });
  });
}

function hideResults() {
  $('search-results').hidden = true;
  state.searchResults = [];
  state.searchIndex = -1;
}

function submitTypedSymbol() {
  const typed = $('symbol-input').value.trim().toUpperCase();
  if (!SYMBOL_RE.test(typed)) {
    showMessage('Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.', true);
    return;
  }
  chooseSymbol({ symbol: typed, name: typed });
}

function chooseSymbol(result) {
  if (!result || !result.symbol) return;
  const symbol = String(result.symbol).toUpperCase();
  // Results can come from the remote search feed; only open a ticker the rest
  // of the app (and the data API) can actually address.
  if (!SYMBOL_RE.test(symbol)) {
    showMessage('Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.', true);
    return;
  }
  if (state.replay) endReplay(false);
  state.symbol = symbol;
  state.name = result.name || state.symbol;
  state.instrument = {
    symbol: state.symbol,
    name: state.name,
    exchange: result.exchange || '',
    type: result.type || '',
  };
  state.overview = null;
  state.spot = null;
  $('symbol-input').value = state.symbol;
  closeSearch();
  updateSymbolHeader();
  saveWorkspace();
  setupLive();
  loadData();
}

/* ------------------------------------------------------------------- tabs */

function selectTab(tab) {
  state.tab = tab;
  for (const button of document.querySelectorAll('.tab')) {
    button.classList.toggle('active', button.dataset.tab === tab);
  }
  for (const pane of document.querySelectorAll('.tab-pane')) {
    pane.classList.toggle('active', pane.dataset.pane === tab);
  }
  if (tab === 'watchlist') {
    renderWatchlist();
    fetchQuotes();
  }
  if (tab === 'summary') renderSummary();
  if (tab === 'alerts') renderAlerts();
  if (tab === 'objects') renderObjectList();
  saveWorkspace();
}

/* ---------------------------------------------------------------- summary */

function computeSummary() {
  if (!state.candles.length) return null;
  const data = candleColumns(state.candles);
  const close = data.close;
  const price = lastValue(close);

  const rsiValue = lastValue(ta.rsi(close, 14));
  const macdResult = ta.macd(close, 12, 26, 9);
  const macdLine = lastValue(macdResult.line);
  const macdSignal = lastValue(macdResult.signal);
  const stochResult = ta.stochastic(data.high, data.low, close, 14, 3, 3);
  const stochValue = lastValue(stochResult.k);
  const ema20 = lastValue(ta.ema(close, 20));
  const sma20 = lastValue(ta.sma(close, 20));
  const sma50 = lastValue(ta.sma(close, 50));
  const sma200 = lastValue(ta.sma(close, 200));
  const adxResult = ta.adx(data.high, data.low, close, 14);
  const adxValue = lastValue(adxResult.adx);
  const plusDI = lastValue(adxResult.plusDI);
  const minusDI = lastValue(adxResult.minusDI);
  const atrValue = lastValue(ta.atr(data.high, data.low, close, 14));

  const rows = [];
  const addRow = (label, value, signal) => rows.push({ label, value, signal });
  const aboveSignal = (reference) =>
    reference == null || price == null ? 'neutral' : price > reference ? 'buy' : 'sell';

  addRow('RSI (14)', rsiValue == null ? '—' : rsiValue.toFixed(2), rsiValue == null ? 'neutral' : rsiValue < 30 ? 'buy' : rsiValue > 70 ? 'sell' : 'neutral');
  addRow('Stochastic %K', stochValue == null ? '—' : stochValue.toFixed(2), stochValue == null ? 'neutral' : stochValue < 20 ? 'buy' : stochValue > 80 ? 'sell' : 'neutral');
  addRow('MACD', macdLine == null ? '—' : macdLine.toFixed(3), macdLine == null || macdSignal == null ? 'neutral' : macdLine > macdSignal ? 'buy' : 'sell');
  addRow('EMA (20)', ema20 == null ? '—' : fmtNumber(ema20), aboveSignal(ema20));
  addRow('SMA (20)', sma20 == null ? '—' : fmtNumber(sma20), aboveSignal(sma20));
  addRow('SMA (50)', sma50 == null ? '—' : fmtNumber(sma50), aboveSignal(sma50));
  addRow('SMA (200)', sma200 == null ? '—' : fmtNumber(sma200), aboveSignal(sma200));
  addRow('ADX (14)', adxValue == null ? '—' : adxValue.toFixed(2), adxValue == null || plusDI == null || minusDI == null ? 'neutral' : adxValue >= 25 ? (plusDI > minusDI ? 'buy' : 'sell') : 'neutral');

  const buys = rows.filter((row) => row.signal === 'buy').length;
  const sells = rows.filter((row) => row.signal === 'sell').length;
  const neutrals = rows.length - buys - sells;
  const score = buys - sells;

  let label = 'Neutral';
  let bias = 'neutral';
  if (score >= 4) {
    label = 'Strong buy';
    bias = 'buy';
  } else if (score >= 2) {
    label = 'Buy';
    bias = 'buy';
  } else if (score <= -4) {
    label = 'Strong sell';
    bias = 'sell';
  } else if (score <= -2) {
    label = 'Sell';
    bias = 'sell';
  }

  let high = -Infinity;
  let low = Infinity;
  let volumeSum = 0;
  for (let i = 0; i < state.candles.length; i++) {
    high = Math.max(high, state.candles[i][2]);
    low = Math.min(low, state.candles[i][3]);
    volumeSum += state.candles[i][5] || 0;
  }
  const first = state.candles[0][4];
  const changePct = first ? ((price - first) / first) * 100 : 0;

  return {
    rows,
    buys,
    sells,
    neutrals,
    score,
    label,
    bias,
    stats: {
      'Period change': `${changePct >= 0 ? '+' : ''}${changePct.toFixed(2)}%`,
      'Period high': fmtNumber(high),
      'Period low': fmtNumber(low),
      'Average volume': formatCompact(volumeSum / Math.max(1, state.candles.length)),
      'ATR (14)': atrValue == null ? '—' : `${fmtNumber(atrValue)} (${((atrValue / price) * 100).toFixed(2)}%)`,
      Bars: String(state.candles.length),
      Timezone: state.settings.timezone || state.dataMeta?.timezone || '—',
      Interval: `${intervalLabel()} · ${rangeLabel()}`,
    },
  };
}

function renderSummary() {
  const summary = computeSummary();
  state.lastSummary = summary;
  const rowsElement = $('summary-rows');
  const statsElement = $('stats-grid');
  const gauge = document.querySelector('.gauge');

  if (!summary) {
    $('summary-score').textContent = '—';
    $('summary-signal').textContent = 'Waiting for data…';
    $('summary-detail').textContent = 'Load a symbol to run the analysis.';
    gauge.className = 'gauge';
    rowsElement.innerHTML = '';
    statsElement.innerHTML = '';
    return;
  }

  $('summary-score').textContent = summary.score > 0 ? `+${summary.score}` : String(summary.score);
  $('summary-signal').textContent = summary.label;
  $('summary-detail').textContent = `${summary.buys} buy · ${summary.sells} sell · ${summary.neutrals} neutral`;
  gauge.className = `gauge ${summary.bias}`;

  rowsElement.innerHTML = summary.rows
    .map(
      (row) => `<div class="summary-row">
        <span>${escapeHtml(row.label)}</span>
        <span class="val">${escapeHtml(row.value)}</span>
        <span class="signal-chip ${row.signal}">${row.signal}</span>
      </div>`,
    )
    .join('');

  statsElement.innerHTML = Object.entries(summary.stats)
    .map(
      ([label, value]) =>
        `<div class="stat"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`,
    )
    .join('');
}

/* -------------------------------------------------------------------- data */

function renderDataTable() {
  const body = $('data-body');
  const count = $('data-count');
  if (!body || !count) return;
  if (!state.candles.length) {
    body.innerHTML = '';
    count.textContent = '0';
    $('data-note').textContent = 'No bars loaded.';
    return;
  }
  const useTime = INTRADAY.has(state.interval);
  const rows = state.candles.slice(-MAX_DATA_ROWS).reverse();
  const html = rows
    .map(([time, open, high, low, close, volume]) => {
      const label = chart.formatCached(useTime ? 'full' : 'dayYear', time);
      return `<tr>
        <td>${escapeHtml(label)}</td>
        <td>${fmtNumber(open)}</td>
        <td>${fmtNumber(high)}</td>
        <td>${fmtNumber(low)}</td>
        <td class="${close >= open ? 'up-text' : 'down-text'}">${fmtNumber(close)}</td>
        <td>${formatCompact(volume)}</td>
      </tr>`;
    })
    .join('');
  body.innerHTML = html;
  count.textContent = String(state.candles.length);
  $('data-note').textContent = `Latest ${rows.length} of ${state.candles.length} bars · ${
    state.dataMeta?.timezone || ''
  }`;
}

function exportCsv() {
  if (!state.candles.length) return;
  const lines = ['time_utc,open,high,low,close,volume'];
  for (const [time, open, high, low, close, volume] of state.candles) {
    lines.push(`${new Date(time).toISOString()},${open},${high},${low},${close},${volume}`);
  }
  downloadBlob(lines.join('\n'), `${state.symbol}-${state.interval}.csv`, 'text/csv;charset=utf-8');
}

/* --------------------------------------------------------------- watchlist */

let watchDragSymbol = null;

function renderWatchlist() {
  const list = $('watchlist-list');
  list.innerHTML = '';
  if (!state.watchlist.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Add symbols to follow their quotes.';
    list.appendChild(empty);
    return;
  }

  for (const symbol of state.watchlist) {
    const quote = state.quotes.get(symbol);
    const item = document.createElement('li');
    item.className = 'list-item watchlist-row';
    item.title = `Load ${symbol}`;
    item.draggable = true;
    item.addEventListener('dragstart', (event) => {
      watchDragSymbol = symbol;
      item.classList.add('dragging');
      event.dataTransfer?.setData('text/plain', symbol);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', () => {
      watchDragSymbol = null;
      item.classList.remove('dragging');
      for (const row of list.querySelectorAll('.drop-before, .drop-after')) {
        row.classList.remove('drop-before', 'drop-after');
      }
    });
    item.addEventListener('dragover', (event) => {
      if (!watchDragSymbol || watchDragSymbol === symbol) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      const rect = item.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      item.classList.toggle('drop-after', after);
      item.classList.toggle('drop-before', !after);
    });
    item.addEventListener('dragleave', () => item.classList.remove('drop-before', 'drop-after'));
    item.addEventListener('drop', (event) => {
      event.preventDefault();
      item.classList.remove('drop-before', 'drop-after');
      const source = watchDragSymbol;
      if (!source || source === symbol) return;
      const rect = item.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      const next = state.watchlist.filter((entry) => entry !== source);
      const at = next.indexOf(symbol);
      next.splice(after ? at + 1 : at, 0, source);
      state.watchlist = next;
      saveWatchlist();
      renderWatchlist();
    });

    const main = document.createElement('div');
    main.className = 'list-main';
    const head = document.createElement('div');
    head.className = 'watch-head';
    const name = document.createElement('span');
    name.className = 'watch-symbol';
    name.textContent = symbol;
    head.appendChild(name);
    const meta = document.createElement('span');
    meta.className = 'list-meta';
    meta.textContent = symbol === state.symbol ? 'On chart' : '';
    main.append(head, meta);

    const price = document.createElement('span');
    price.className = 'watch-price';
    price.textContent = quote ? formatWatchPrice(quote.price) : '—';

    const change = document.createElement('span');
    change.className = `watch-change ${quote ? (quote.change >= 0 ? 'up' : 'down') : ''}`;
    change.textContent = quote
      ? `${quote.change >= 0 ? '+' : ''}${quote.changePct.toFixed(2)}%`
      : '';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-btn tiny';
    remove.title = 'Remove from watchlist';
    remove.textContent = '×';
    remove.addEventListener('click', (event) => {
      event.stopPropagation();
      state.watchlist = state.watchlist.filter((item) => item !== symbol);
      saveWatchlist();
      renderWatchlist();
    });

    if (!quote) {
      main.title = 'Quote pending';
    }
    item.append(main, price, change, remove);
    item.addEventListener('click', () => {
      chooseSymbol(lookupInstrument(symbol) || { symbol, name: symbol });
    });
    list.appendChild(item);
  }
}

async function fetchQuotes() {
  const symbols = state.watchlist.slice(0, 15);
  if (!symbols.length) return;
  try {
    const payload = await fetchJSON(`/api/quotes?symbols=${encodeURIComponent(symbols.join(','))}`);
    for (const quote of payload.results || []) state.quotes.set(quote.symbol, quote);
    renderWatchlist();
  } catch {
    /* quotes are best-effort */
  }
}

function addWatchSymbol() {
  const input = $('watchlist-input');
  const symbol = input.value.trim().toUpperCase();
  if (!SYMBOL_RE.test(symbol)) return;
  if (!state.watchlist.includes(symbol)) {
    state.watchlist.push(symbol);
    saveWatchlist();
  }
  input.value = '';
  renderWatchlist();
  fetchQuotes();
}

/* ----------------------------------------------------------------- settings */

function chartOptionsFromSettings() {
  return {
    chartType: state.settings.chartType,
    logScale: state.settings.logScale,
    showGrid: state.settings.showGrid,
    background: state.settings.background,
    gridColor: state.settings.gridColor,
    upColor: state.settings.upColor,
    downColor: state.settings.downColor,
    upBorderColor: state.settings.upBorderColor,
    downBorderColor: state.settings.downBorderColor,
    upWickColor: state.settings.upWickColor,
    downWickColor: state.settings.downWickColor,
    borderVisible: state.settings.borderVisible,
    wickVisible: state.settings.wickVisible,
    lineColor: state.settings.lineColor,
  };
}

function syncSettingsUi() {
  $('set-chart-type').value = state.settings.chartType;
  $('set-background').value = state.settings.background;
  $('set-grid-color').value = state.settings.gridColor;
  $('set-up-color').value = state.settings.upColor;
  $('set-down-color').value = state.settings.downColor;
  $('set-up-border-color').value = state.settings.upBorderColor;
  $('set-down-border-color').value = state.settings.downBorderColor;
  $('set-up-wick-color').value = state.settings.upWickColor;
  $('set-down-wick-color').value = state.settings.downWickColor;
  $('set-border-visible').checked = state.settings.borderVisible;
  $('set-wick-visible').checked = state.settings.wickVisible;
  $('set-line-color').value = state.settings.lineColor;
  $('set-grid').checked = state.settings.showGrid;
  $('set-log').checked = state.settings.logScale;
  $('set-live').checked = state.settings.live;
  $('set-chart-shift').value = String(state.settings.chartShift);
  $('live-toggle').classList.toggle('on', state.settings.live);
}

function updateSetting(key, value) {
  state.settings[key] = value;
  chart.setOptions(chartOptionsFromSettings());
  if (key === 'chartShift') chart.setChartShift(value);
  if (key === 'live') {
    // Remember an explicit stop so a reload does not silently switch it on.
    state.settings.liveOff = !value;
    setupLive();
  }
  if (key === 'timezone') {
    chart.setTimezone(value || null);
    updateClock();
    renderDataTable();
    renderDetails();
  }
  syncSettingsUi();
  syncChartTypeUi();
  saveWorkspace();
}

// Offered in the bottom-bar UTC button. "Exchange time" follows the zone the
// data feed reports for the symbol; the rest are fixed display zones.
const TIMEZONE_OPTIONS: Array<[string, string]> = [
  ['', 'Exchange time'],
  ['UTC', 'UTC'],
  ['Africa/Nairobi', 'Nairobi'],
  ['Africa/Lagos', 'Lagos'],
  ['Africa/Johannesburg', 'Johannesburg'],
  ['Europe/London', 'London'],
  ['Europe/Paris', 'Paris'],
  ['Europe/Berlin', 'Berlin'],
  ['Europe/Zurich', 'Zurich'],
  ['Europe/Istanbul', 'Istanbul'],
  ['Europe/Moscow', 'Moscow'],
  ['America/New_York', 'New York'],
  ['America/Chicago', 'Chicago'],
  ['America/Los_Angeles', 'Los Angeles'],
  ['America/Toronto', 'Toronto'],
  ['America/Sao_Paulo', 'Sao Paulo'],
  ['Asia/Dubai', 'Dubai'],
  ['Asia/Karachi', 'Karachi'],
  ['Asia/Kolkata', 'Mumbai'],
  ['Asia/Dhaka', 'Dhaka'],
  ['Asia/Bangkok', 'Bangkok'],
  ['Asia/Jakarta', 'Jakarta'],
  ['Asia/Singapore', 'Singapore'],
  ['Asia/Hong_Kong', 'Hong Kong'],
  ['Asia/Shanghai', 'Shanghai'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Asia/Seoul', 'Seoul'],
  ['Australia/Sydney', 'Sydney'],
  ['Pacific/Auckland', 'Auckland'],
];

function timezoneClock(zone: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: zone || 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '—';
  }
}

function setupTimezoneMenu() {
  const button = $('tz-btn');
  const menu = $('tz-menu');
  if (!button || !menu) return;

  const renderMenu = () => {
    const current = state.settings.timezone || '';
    menu.innerHTML = '';
    for (const [id, label] of TIMEZONE_OPTIONS) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `menu-item${id === current ? ' active' : ''}`;
      const name = document.createElement('span');
      name.textContent = label;
      const time = document.createElement('span');
      time.className = 'tz-time';
      time.textContent = timezoneClock(id || state.dataMeta?.timezone || 'UTC');
      item.append(name, time);
      item.addEventListener('click', () => {
        updateSetting('timezone', id);
        menu.hidden = true;
      });
      menu.appendChild(item);
    }
  };

  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (menu.hidden) renderMenu();
    menu.hidden = !menu.hidden;
  });
  document.addEventListener('click', (event) => {
    if (menu.hidden) return;
    const target = event.target;
    if (target instanceof Node && (menu.contains(target) || button.contains(target))) return;
    menu.hidden = true;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') menu.hidden = true;
  });
}

function mergeLiveBars(bars) {
  if (!Array.isArray(bars) || !bars.length) return false;
  const rows = state.candles;
  let changed = false;
  for (const row of bars) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const last = rows.length - 1;
    if (last >= 0 && row[0] === rows[last][0]) {
      rows[last] = row;
      changed = true;
    } else if (last < 0 || row[0] > rows[last][0]) {
      rows.push(row);
      changed = true;
    } else {
      for (let i = Math.max(0, last - 24); i <= last; i++) {
        if (rows[i][0] === row[0]) {
          rows[i] = row;
          changed = true;
          break;
        }
      }
    }
  }
  return changed;
}

function closeSpotStream() {
  if (state.spotStream) {
    state.spotStream.close();
    state.spotStream = null;
  }
}

function spotStatusLabel(tick) {
  const closed = String(tick.marketState || '').toLowerCase() === 'closed' || tick.stale;
  if (closed) return 'spot · market closed';
  const age = Number(tick.ageMs);
  if (!Number.isFinite(age) || age < 1500) return 'spot · live';
  return `spot · ${(age / 1000).toFixed(1)}s`;
}

function renderSpotStatus(tick) {
  setStatus(
    `${state.candles.length} bars · ${intervalLabel()} · ${rangeLabel()} · ${spotStatusLabel(tick)}`,
  );
  const status = $('status');
  status.title = [tick.feed, tick.source, tick.bid ? `bid ${tick.bid}` : '', tick.ask ? `ask ${tick.ask}` : '']
    .filter(Boolean)
    .join(' · ');
}

function syncLatestCandle(price, timestamp) {
  const last = state.candles[state.candles.length - 1];
  if (!last) return;
  const time = Number(timestamp);
  if (Number.isFinite(time) && time < last[0]) return;
  last[4] = price;
  last[2] = Math.max(last[2], price);
  last[3] = Math.min(last[3], price);
}

function appendSecondBar(price, timestamp) {
  const size = state.interval === '15s' ? 15000 : 30000;
  const stamp = Math.floor((Number(timestamp) || Date.now()) / size) * size;
  const last = state.candles[state.candles.length - 1];
  if (!last || stamp > last[0]) {
    const bar = [stamp, price, price, price, price, 0];
    state.candles.push(bar);
    state.liveBarTime = stamp;
    if (!chart.count) {
      chart.setData(state.candles, {
        symbol: state.symbol,
        intervalLabel: intervalLabel(),
        name: state.name,
        candles: state.candles,
      });
      hideMessage();
      recomputeIndicators();
    } else {
      chart.updateLive([bar], price);
    }
    setStatus(`${state.candles.length} bars · ${intervalLabel()} · built from live ticks`);
    return;
  }
  last[4] = price;
  last[2] = Math.max(last[2], price);
  last[3] = Math.min(last[3], price);
  chart.updateLive([last], price);
}

function applySpotTick(tick) {
  if (!tick || state.replay) return;
  if (String(tick.symbol).toUpperCase() !== state.symbol) return;
  const price = Number(tick.price);
  if (!Number.isFinite(price)) return;

  state.spot = tick;
  state.livePrice = price;
  if (SECOND_INTERVALS.has(state.interval)) appendSecondBar(price, tick.timestamp);
  else syncLatestCandle(price, tick.timestamp);
  const previous = Number(tick.previousClose);
  if (Number.isFinite(previous)) {
    const previousChanged = previous !== state.livePrevClose;
    state.livePrevClose = previous;
    if (previousChanged) renderDetails();
  }
  chart.updateSpot(price, Number(tick.timestamp) || null);
  renderQuote();
  renderSpotStatus(tick);
  checkAlerts();
}

function setupSpotStream() {
  closeSpotStream();
  if (!state.settings.live || state.replay) return;
  if (typeof EventSource === 'undefined') return;
  const symbol = state.symbol;
  const source = new EventSource(`/api/stream?symbol=${encodeURIComponent(symbol)}`);
  state.spotStream = source;
  source.onmessage = (event) => {
    if (state.spotStream !== source) return;
    try {
      applySpotTick(JSON.parse(event.data));
    } catch {
      /* malformed frame: keep the stream alive */
    }
  };
  source.addEventListener('unsupported', () => {
    source.close();
    if (state.spotStream === source) state.spotStream = null;
  });
}

function applyLiveTick(data) {
  if (!data || String(data.symbol).toUpperCase() !== state.symbol) return;
  const bars = data.liveInterval === state.interval ? data.bars || [] : [];
  const changed = mergeLiveBars(bars);
  const price = Number(data.price);
  // A poll can finish just after a newer SSE tick. Never let the older HTTP
  // snapshot move the last price or close backwards; the stream wins.
  const streamNewer =
    state.spot &&
    data.spot &&
    Number(state.spot.timestamp) > Number(data.spot.timestamp);
  chart.updateLive(bars, Number.isFinite(price) && !streamNewer ? price : null);
  if (Number.isFinite(price) && !streamNewer) {
    state.livePrice = price;
    if (data.spot) state.spot = data.spot;
    const previousClose = Number(data.previousClose) || null;
    const previousChanged = previousClose !== state.livePrevClose;
    state.livePrevClose = previousClose;
    renderQuote();
    if (previousChanged) renderDetails();
  }
  if (state.spot && Number.isFinite(state.livePrice)) {
    if (!SECOND_INTERVALS.has(state.interval)) syncLatestCandle(state.livePrice, state.spot.timestamp);
    chart.updateSpot(state.livePrice, Number(state.spot.timestamp) || null);
  }
  const lastTime = state.candles.length ? state.candles[state.candles.length - 1][0] : null;
  if (changed && lastTime !== state.liveBarTime) {
    state.liveBarTime = lastTime;
    recomputeIndicators();
    renderDataTable();
  }
  if (data.spot) {
    renderSpotStatus(data.spot);
  } else {
    const age = Number(data.ageMs) || 0;
    setStatus(
      `${state.candles.length} bars · ${intervalLabel()} · ${rangeLabel()} · live ${age < 1500 ? 'now' : `${(age / 1000).toFixed(1)}s`}`,
    );
  }
}

async function pollLive() {
  if (state.liveInFlight || state.replay || !state.settings.live) return;
  state.liveInFlight = true;
  const symbol = state.symbol;
  try {
    const data = await fetchJSON(
      `/api/live?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(state.interval)}`,
    );
    if (state.symbol === symbol) applyLiveTick(data);
    if (Date.now() - state.lastRefreshAt > 60000) {
      state.lastRefreshAt = Date.now();
      loadData({ silent: true, preserveView: true });
    }
  } catch {
    /* the tape retries on the next frame */
  } finally {
    state.liveInFlight = false;
  }
}

function setupLive() {
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }
  $('live-toggle').classList.toggle('on', state.settings.live);
  $('set-live').checked = state.settings.live;
  if (!state.settings.live) {
    closeSpotStream();
    state.spot = null;
    return;
  }
  setupSpotStream();
  state.lastRefreshAt = Date.now();
  const period = INTRADAY.has(state.interval) ? 250 : 1500;
  state.liveTimer = setInterval(() => {
    if (document.hidden || state.replay) return;
    pollLive();
  }, period);
  pollLive();
}

/* -------------------------------------------------------------------- tools */

function setupTools() {
  for (const button of document.querySelectorAll('#draw-tools .tool[data-tool]')) {
    button.addEventListener('click', () => chart.setTool(button.dataset.tool));
  }
  $('clear-drawings').addEventListener('click', () => chart.clearDrawings());
  $('settings-clear-drawings').addEventListener('click', () => chart.clearDrawings());
}

function setActiveToolButton(tool) {
  for (const button of document.querySelectorAll('#draw-tools .tool[data-tool]')) {
    button.classList.toggle('active', button.dataset.tool === tool);
  }
}

/* -------------------------------------------------------------------- setup */

function openPanel(tab) {
  document.body.classList.add('panel-open');
  if (tab) selectTab(tab);
}

function applyPanelWidth(width) {
  const next = clampPanelWidth(width);
  state.settings.panelWidth = next;
  document.documentElement.style.setProperty('--panel-width', `${next}px`);
  return next;
}

function setupPanel() {
  // On a phone the right panel is a drawer: start with the chart full screen
  // and let the panel slide over it only when it is asked for.
  if (window.matchMedia('(max-width: 720px)').matches) {
    document.body.classList.remove('panel-open');
  }
  $('toggle-panel').addEventListener('click', () => {
    document.body.classList.toggle('panel-open');
  });

  // Drag the panel's left edge to trade panel width for chart width.
  const resizer = $('panel-resizer');
  if (resizer) {
    let drag = null;
    resizer.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      drag = { startX: event.clientX, startWidth: state.settings.panelWidth || 360 };
      resizer.classList.add('dragging');
      resizer.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    resizer.addEventListener('pointermove', (event) => {
      if (!drag) return;
      applyPanelWidth(drag.startWidth - (event.clientX - drag.startX));
    });
    const stop = (event) => {
      if (!drag) return;
      drag = null;
      resizer.classList.remove('dragging');
      try {
        resizer.releasePointerCapture?.(event.pointerId);
      } catch {
        /* capture may already be gone */
      }
      saveWorkspace();
    };
    resizer.addEventListener('pointerup', stop);
    resizer.addEventListener('pointercancel', stop);
    resizer.addEventListener('dblclick', () => {
      applyPanelWidth(360);
      saveWorkspace();
    });
    window.addEventListener('resize', () => applyPanelWidth(state.settings.panelWidth));
  }
  $('close-panel').addEventListener('click', () => {
    document.body.classList.remove('panel-open');
  });
  $('open-search').addEventListener('click', openSearch);
  $('quick-search').addEventListener('click', openSearch);
  $('open-indicators').addEventListener('click', () => openPanel('indicators'));
  $('open-settings').addEventListener('click', () => openPanel('settings'));
  $('open-alert').addEventListener('click', openAlertModal);
  $('new-alert').addEventListener('click', openAlertModal);
  $('close-alert').addEventListener('click', closeAlertModal);
  $('create-alert').addEventListener('click', createAlert);
  $('alert-modal').addEventListener('mousedown', (event) => {
    if (event.target === $('alert-modal')) closeAlertModal();
  });

  $('close-indicator-modal').addEventListener('click', closeIndicatorSettings);
  $('indicator-modal-done').addEventListener('click', closeIndicatorSettings);
  $('indicator-modal-remove').addEventListener('click', () => {
    const id = indicatorModalId;
    closeIndicatorSettings();
    if (id) removeIndicator(id);
  });
  $('indicator-modal-visible').addEventListener('change', (event) => {
    const definition = state.active.find((item) => item.id === indicatorModalId);
    if (!definition) return;
    definition.hidden = !event.target.checked;
    saveWorkspace();
    recomputeIndicators();
  });
  $('indicator-modal').addEventListener('mousedown', (event) => {
    if (event.target === $('indicator-modal')) closeIndicatorSettings();
  });

  $('close-drawing-modal').addEventListener('click', closeDrawingSettings);
  $('drawing-modal-done').addEventListener('click', closeDrawingSettings);
  $('drawing-modal-duplicate').addEventListener('click', () => {
    if (!drawingModalId) return;
    const id = chart.duplicateDrawing(drawingModalId);
    renderObjectList();
    if (id) openDrawingSettings(id);
  });
  $('drawing-modal-lock').addEventListener('change', (event) => {
    if (!drawingModalId) return;
    chart.setDrawingLocked(drawingModalId, event.target.checked);
    renderObjectList();
  });
  $('drawing-modal-remove').addEventListener('click', () => {
    const id = drawingModalId;
    closeDrawingSettings();
    if (id) {
      chart.removeDrawing(id);
      renderObjectList();
    }
  });
  $('drawing-modal').addEventListener('mousedown', (event) => {
    if (event.target === $('drawing-modal')) closeDrawingSettings();
  });

  $('interval-btn').addEventListener('click', (event) => {
    event.stopPropagation();
    $('charttype-menu').hidden = true;
    $('interval-menu').hidden = !$('interval-menu').hidden;
  });
  $('charttype-btn').addEventListener('click', (event) => {
    event.stopPropagation();
    $('interval-menu').hidden = true;
    $('charttype-menu').hidden = !$('charttype-menu').hidden;
  });
  for (const button of document.querySelectorAll('#charttype-menu [data-charttype]')) {
    button.addEventListener('click', () => {
      updateSetting('chartType', button.dataset.charttype);
      $('charttype-menu').hidden = true;
      syncChartTypeUi();
    });
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.tv-menu-wrap')) {
      $('interval-menu').hidden = true;
      $('charttype-menu').hidden = true;
    }
  });

  $('undo-btn').addEventListener('click', undoDrawing);
  $('redo-btn').addEventListener('click', redoDrawing);
  $('replay-btn').addEventListener('click', () => {
    if (state.replay) {
      endReplay(true);
    } else {
      startReplay();
    }
    $('replay-btn').classList.toggle('active', Boolean(state.replay));
  });
  $('replay-play').addEventListener('click', toggleReplayPlay);
  $('replay-step').addEventListener('click', stepReplay);
  $('replay-exit').addEventListener('click', () => endReplay(true));

  $('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* fullscreen can be blocked by the browser */
    }
  });

  $('zoom-in').addEventListener('click', () => chart.zoomBy(0.75));
  $('zoom-out').addEventListener('click', () => chart.zoomBy(1.33));
  $('scroll-left').addEventListener('click', () => chart.scrollBy(-1));
  $('scroll-right').addEventListener('click', () => chart.scrollBy(1));

  $('detail-technicals').addEventListener('click', (event) => {
    if (event.target.closest('[data-tech-tab]')) openPanel(event.target.closest('[data-tech-tab]').dataset.techTab);
  });

  $('new-indicator').addEventListener('click', () => {
    openPanel('indicators');
    openEditor(null);
  });
  $('close-editor').addEventListener('click', closeEditor);
  $('run-indicator').addEventListener('click', () => applyEditor(false));
  $('save-indicator').addEventListener('click', () => applyEditor(true));
  $('refresh').addEventListener('click', () => loadData());
  $('live-toggle').addEventListener('click', () => updateSetting('live', !state.settings.live));
  const exportButton = $('export-csv');
  if (exportButton) exportButton.addEventListener('click', exportCsv);

  for (const button of document.querySelectorAll('.tab')) {
    button.addEventListener('click', () => selectTab(button.dataset.tab));
  }

  for (const button of document.querySelectorAll('.snippet')) {
    button.addEventListener('click', () => {
      const text = SNIPPETS[button.dataset.snippet];
      if (text) insertSnippet(text);
    });
  }

  $('snapshot').addEventListener('click', () => {
    try {
      const url = chart.snapshot();
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${state.symbol}-${state.interval}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      showMessage('Could not export the chart image.', true);
    }
  });

  $('watchlist-form').addEventListener('submit', (event) => {
    event.preventDefault();
    addWatchSymbol();
  });

  $('set-chart-type').addEventListener('change', (event) => updateSetting('chartType', event.target.value));
  $('set-background').addEventListener('input', (event) => updateSetting('background', event.target.value));
  $('set-grid-color').addEventListener('input', (event) => updateSetting('gridColor', event.target.value));
  $('set-up-color').addEventListener('input', (event) => updateSetting('upColor', event.target.value));
  $('set-down-color').addEventListener('input', (event) => updateSetting('downColor', event.target.value));
  $('set-up-border-color').addEventListener('input', (event) => updateSetting('upBorderColor', event.target.value));
  $('set-down-border-color').addEventListener('input', (event) => updateSetting('downBorderColor', event.target.value));
  $('set-up-wick-color').addEventListener('input', (event) => updateSetting('upWickColor', event.target.value));
  $('set-down-wick-color').addEventListener('input', (event) => updateSetting('downWickColor', event.target.value));
  $('set-border-visible').addEventListener('change', (event) => updateSetting('borderVisible', event.target.checked));
  $('set-wick-visible').addEventListener('change', (event) => updateSetting('wickVisible', event.target.checked));
  $('set-line-color').addEventListener('input', (event) => updateSetting('lineColor', event.target.value));
  $('set-grid').addEventListener('change', (event) => updateSetting('showGrid', event.target.checked));
  $('set-log').addEventListener('change', (event) => updateSetting('logScale', event.target.checked));
  $('set-live').addEventListener('change', (event) => updateSetting('live', event.target.checked));
  $('set-chart-shift').addEventListener('change', (event) =>
    updateSetting('chartShift', clampShift(event.target.value)),
  );
  $('reset-view').addEventListener('click', () => chart.resetView());
  $('settings-reset-scale').addEventListener('click', () => chart.resetPriceScale());
}

function setupEditor() {
  const input = $('indicator-code');
  input.addEventListener('input', updateEditorHighlight);
  input.addEventListener('scroll', syncEditorScroll);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.value = `${input.value.slice(0, start)}  ${input.value.slice(end)}`;
      input.selectionStart = input.selectionEnd = start + 2;
      updateEditorHighlight();
    }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      applyEditor(false);
    }
  });
}

function setupKeyboard() {
  document.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    const mod = event.metaKey || event.ctrlKey;

    if (mod && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === '/' && !typing) {
      event.preventDefault();
      openSearch();
    }
    if (mod && event.key.toLowerCase() === 'z' && !typing) {
      event.preventDefault();
      if (event.shiftKey) redoDrawing();
      else undoDrawing();
    }
    if (mod && event.key.toLowerCase() === 'y' && !typing) {
      event.preventDefault();
      redoDrawing();
    }
    if (event.key === 'Escape') {
      chart.cancelAction();
      closeSearch();
      closeAlertModal();
      $('interval-menu').hidden = true;
      $('charttype-menu').hidden = true;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && !typing) {
      if (chart.selectedId) {
        event.preventDefault();
        chart.deleteSelected();
      }
    }
  });
}

function setupChartCallbacks() {
  chart.onRenderStats = (stats) => {
    state.renderStats = stats;
    renderStatus();
  };
  chart.onChartShiftChange = (bars) => {
    state.settings.chartShift = clampShift(bars);
    const input = $('set-chart-shift');
    if (input) input.value = String(state.settings.chartShift);
    persistState();
  };
  chart.onDrawingsChange = (drawings) => {
    const list = Array.isArray(drawings) ? drawings : [];
    const positions = list.filter(isPositionDrawing);
    const locals = list.filter((drawing) => drawing && !isPositionDrawing(drawing));
    const sharedKey = sharedDrawingKey();
    const localKey = drawingKey();
    const previousShared = drawingBucket(sharedKey);
    const previousLocal = drawingBucket(localKey);
    const sharedChanged = JSON.stringify(previousShared) !== JSON.stringify(positions);
    const localChanged = JSON.stringify(previousLocal) !== JSON.stringify(locals);
    if (!state.applyingHistory && (sharedChanged || localChanged)) {
      const entry = sharedChanged
        ? { key: sharedKey, list: previousShared }
        : { key: localKey, list: previousLocal };
      state.undoStack.push(entry);
      if (state.undoStack.length > 40) state.undoStack.shift();
      state.redoStack = [];
    }
    if (positions.length) state.drawings[sharedKey] = positions;
    else delete state.drawings[sharedKey];
    // One copy of a position is enough: strip the per-interval duplicates an
    // older workspace may still hold, so the same trade cannot be saved twice.
    for (const key of Object.keys(state.drawings)) {
      if (key === sharedKey || key.split('|')[0] !== state.symbol) continue;
      const list = state.drawings[key];
      if (!Array.isArray(list)) continue;
      const rest = list.filter((drawing) => !isPositionDrawing(drawing));
      if (rest.length) state.drawings[key] = rest;
      else delete state.drawings[key];
    }
    if (locals.length) state.drawings[localKey] = locals;
    else delete state.drawings[localKey];
    saveDrawings();
    renderObjectList();
    updateHistoryButtons();
  };
  chart.onToolChange = (tool) => setActiveToolButton(tool);
  chart.onViewChange = () => captureChartView();
  chart.onLegendClick = (id) => openIndicatorSettings(id);
  chart.onDrawingClick = (id) => openDrawingSettings(id);

  // A refresh or a backgrounded tab can land inside the view-save debounce, so
  // flush the visible chart view before the page goes away.
  const flushChartView = () => {
    if (chart.count) state.views[drawingKey()] = chart.getViewState();
    persistState();
  };
  window.addEventListener('beforeunload', flushChartView);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushChartView();
  });
}

async function boot() {
  // Test hook: headless checks read the live view and run any built-in indicator
  // against the loaded candles instead of guessing from pixels.
  globalThis.__pyview = {
    chart,
    state,
    listBuiltins: () =>
      BUILTIN_INDICATORS.map((entry) => ({ id: entry.id, name: entry.name, pane: entry.pane })),
    visible: () => chart.visible(),
    legendHits: () => chart.legendHits.map((hit) => ({ ...hit })),
    runBuiltin: (id: string) => {
      const definition = BUILTIN_INDICATORS.find((entry) => entry.id === id);
      if (!definition) return { ok: false, error: 'unknown indicator: ' + id };
      return runIndicator(definition, candleColumns(state.candles), {}, {
        meta: state.dataMeta,
        precision: chart.precision,
      });
    },
  };
  initFactory();
  setupChartCallbacks();
  setupSearch();
  setupTimezoneMenu();
  setupPanel();
  setupEditor();
  setupKeyboard();
  setupTools();
  setupEditorDefaults();

  try {
    state.meta = await fetchJSON('/api/meta');
  } catch {
    // Never leave the app dead on the loading screen: the interval toolbar,
    // watchlist and symbol search all know their defaults locally.
    state.meta = fallbackMeta();
    state.metaOffline = true;
    showMessage(OFFLINE_META_MESSAGE, true);
    setStatus('Offline · retrying');
  }

  await loadPersistedState();
  // An old workspace can point at a symbol this build no longer carries (the
  // removed Deriv synthetics, for example). Never boot into an empty chart.
  const known = new Set((state.meta?.instruments || []).map((item) => item.symbol));
  if (known.size && !known.has(state.symbol)) {
    const fallback =
      (state.meta.instruments || []).find((item) => item.symbol === DEFAULT_SYMBOL) ||
      state.meta.instruments[0];
    if (fallback) {
      state.symbol = fallback.symbol;
      state.name = fallback.name || fallback.symbol;
      state.instrument = {
        symbol: fallback.symbol,
        name: fallback.name || fallback.symbol,
        exchange: fallback.exchange || '',
        type: fallback.category || fallback.type || '',
      };
    }
  }
  applyPanelWidth(state.settings.panelWidth);
  if (!state.active.length) {
    for (const id of [VOLUME_INDICATOR_ID, 'builtin:sessions', 'builtin:liquidity']) {
      const definition = BUILTIN_INDICATORS.find((item) => item.id === id);
      if (!definition) continue;
      state.active.push({
        id: definition.id,
        sourceId: definition.id,
        name: definition.name,
        pane: definition.pane,
        code: definition.code,
        allowEmpty: definition.allowEmpty,
        inputs: {},
        hidden: false,
      });
    }
  }

  chart.setOptions(chartOptionsFromSettings());
  chart.setChartShift(state.settings.chartShift);
  chart.setTimezone(state.settings.timezone || null);
  $('symbol-input').value = state.symbol;
  updateSymbolHeader();
  renderIntervals();
  renderRanges();
  renderLibrary();
  renderActiveList();
  renderObjectList();
  renderWatchlist();
  renderAlerts();
  renderSummary();
  renderDataTable();
  renderDetails();
  syncSettingsUi();
  syncChartTypeUi();
  updateHistoryButtons();
  setupLive();
  updateClock();
  state.clockTimer = setInterval(updateClock, 1000);
  selectTab(state.tab);

  state.quoteTimer = setInterval(() => {
    if (!document.hidden) fetchQuotes();
  }, 5000);

  await loadData();
  fetchQuotes();
  if (state.metaOffline) retryMeta();
}

/** Poll for the data service after a failed first look, then resync the UI. */
async function retryMeta(attempt = 0) {
  clearTimeout(state.metaRetry);
  try {
    const meta = await fetchJSON('/api/meta');
    if (!meta || !Array.isArray(meta.intervals) || !meta.intervals.length) {
      throw new Error('Invalid server metadata');
    }
    state.meta = meta;
    state.metaOffline = false;
    if (!meta.intervals.some((item) => item.id === state.interval)) {
      const preferred = meta.intervals.find((item) => item.id === meta.defaultInterval);
      state.interval = preferred ? preferred.id : meta.intervals[0].id;
    }
    const spec = meta.intervals.find((item) => item.id === state.interval);
    if (spec && !spec.ranges.some((item) => item.id === state.range)) {
      state.range = preferredRange(spec);
    }
    renderIntervals();
    renderRanges();
    if ($('chart-message').textContent === OFFLINE_META_MESSAGE) hideMessage();
    setStatus('Connected');
    if (!state.candles.length) loadData();
    return;
  } catch {
    state.metaOffline = true;
  }
  if (attempt < 20) {
    state.metaRetry = setTimeout(
      () => retryMeta(attempt + 1),
      Math.min(30000, 2000 + attempt * 1000),
    );
  }
}

function setupEditorDefaults() {
  $('indicator-code').value = INDICATOR_TEMPLATE;
  updateEditorHighlight();
  $('indicator-name').value = 'My indicator';
}

boot();
