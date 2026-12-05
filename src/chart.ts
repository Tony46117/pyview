// Layered canvas chart: a static layer (candles, volume, panes, axes,
// drawings) and a cheap overlay layer (crosshair, legends, drawing preview).
// Mouse movement only repaints the overlay, which keeps interaction latency low.

const COLORS = {
  background: '#131722',
  grid: '#1e2430',
  border: '#2a2e39',
  text: '#9aa4b8',
  textStrong: '#dfe4ee',
  textMuted: '#787b86',
  crosshair: '#7c8798',
  badge: '#3a3f4b',
  volumeUp: 'rgba(38, 166, 154, 0.45)',
  volumeDown: 'rgba(239, 83, 80, 0.45)',
  drawing: '#f0b90b',
};

const MIN_BARS = 12;
const MAX_PANES = 4;
const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const DRAW_TOOLS = new Set([
  'trendline',
  'hline',
  'rect',
  'fib',
  'measure',
  'longpos',
  'shortpos',
  'frvp',
  'eraser',
]);

// Position tools start with the same defaults TradingView ships, so the Qty and
// risk-reward label reads sensibly before the account size is edited.
const POSITION_DEFAULTS = {
  accountSize: 10000,
  riskPercent: 1,
  lotSize: 1,
  leverage: 1,
  qtyPrecision: 2,
};

// A position is a finite object on the time axis, not a band glued to the right
// edge: it starts at the entry bar and spans this many bars until its right edge
// is dragged. TradingView's tool behaves the same way.
const POSITION_BARS = 24;
const POSITION_TYPES = new Set(['longpos', 'shortpos']);

// Every drawing carries its own look. The object settings dialog stores the
// overrides under `settings`, so any line, box or Fibonacci object can be
// restyled, not just positions.
const DRAWING_STYLE_DEFAULTS = { color: '#f0b90b', lineWidth: 1.4, lineStyle: 'solid' };
const DRAWING_DASHES = {
  solid: [],
  dashed: [6, 4],
  dotted: [2, 3],
};

function drawingStyle(drawing) {
  const settings = (drawing && drawing.settings) || {};
  const lineStyle = DRAWING_DASHES[settings.lineStyle] ? settings.lineStyle : DRAWING_STYLE_DEFAULTS.lineStyle;
  const color =
    typeof settings.color === 'string' && /^#[0-9a-f]{6}$/i.test(settings.color)
      ? settings.color
      : DRAWING_STYLE_DEFAULTS.color;
  const width = Math.min(Math.max(Number(settings.lineWidth) || DRAWING_STYLE_DEFAULTS.lineWidth, 0.5), 8);
  return { color, width, lineStyle, dash: DRAWING_DASHES[lineStyle] };
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Colour and number formatting happen inside the per-frame draw loops, so the
// parses and Intl objects are memoised instead of rebuilt for every bar.
const alphaCache = new Map();
function withAlpha(hex, alpha) {
  const key = `${hex}|${alpha}`;
  const hit = alphaCache.get(key);
  if (hit !== undefined) return hit;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!match) return hex;
  const value = `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`;
  if (alphaCache.size > 256) alphaCache.clear();
  alphaCache.set(key, value);
  return value;
}

// Chart text follows the chosen background so a light theme stays readable
// instead of washing the labels and axes out.
const uiCache = new Map();
function uiColorsFor(background) {
  const key = String(background || '');
  const hit = uiCache.get(key);
  if (hit) return hit;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(key);
  let luminance = 0.09;
  if (match) {
    luminance =
      (0.2126 * parseInt(match[1], 16) + 0.7152 * parseInt(match[2], 16) + 0.0722 * parseInt(match[3], 16)) /
      255;
  }
  const colors =
    luminance > 0.55
      ? { base: '#5d606b', strong: '#131722', muted: '#787b86' }
      : { base: '#9aa4b8', strong: '#dfe4ee', muted: '#787b86' };
  if (uiCache.size > 32) uiCache.clear();
  uiCache.set(key, colors);
  return colors;
}

const numberFormats = new Map();
function numberFormat(digits) {
  let formatter = numberFormats.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    numberFormats.set(digits, formatter);
  }
  return formatter;
}

function niceStep(range, targetTicks) {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const rough = range / Math.max(1, targetTicks);
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalised = rough / power;
  let nice = 10;
  if (normalised <= 1) nice = 1;
  else if (normalised <= 2) nice = 2;
  else if (normalised <= 2.5) nice = 2.5;
  else if (normalised <= 5) nice = 5;
  return nice * power;
}

const digitsForStep = (step) =>
  !Number.isFinite(step) || step <= 0 ? 2 : clamp(Math.ceil(-Math.log10(step)), 0, 8);

function formatCompact(value) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return String(Math.round(value));
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class Chart {
  constructor(baseCanvas, overlayCanvas) {
    this.canvas = baseCanvas;
    this.ctx = baseCanvas.getContext('2d');
    this.overlay = overlayCanvas;
    this.octx = overlayCanvas.getContext('2d');

    this.options = {
      chartType: 'candles',
      logScale: false,
      showGrid: true,
      background: '#131722',
      gridColor: '#1e2430',
      upColor: '#26a69a',
      downColor: '#ef5350',
      upBorderColor: '#26a69a',
      downBorderColor: '#ef5350',
      upWickColor: '#26a69a',
      downWickColor: '#ef5350',
      borderVisible: true,
      wickVisible: true,
      lineColor: '#4c9aff',
    };
    this.ui = uiColorsFor(this.options.background);
    // Volume is an indicator now: the app turns this strip on or off from the
    // indicator list instead of baking it into the chart options.
    this.volumeVisible = true;

    this.meta = {};
    // The chart time zone is chosen in the app; it falls back to the exchange
    // zone reported with the data until the user picks one.
    this.timezone = null;
    this.indicators = [];
    this.drawings = [];
    this.tool = 'cursor';
    this.selectedId = null;
    this.pendingDrawing = null;
    this.dragging = null;
    this.panning = null;
    this.manualScale = null;
    this.axisDrag = null;
    this.timeDrag = null;
    this.lastPrice = null;
    this.mouse = { x: null, y: null, inside: false };
    // Touch tracking: two fingers pinch the chart, one finger pans it.
    this.pointers = new Map();
    this.pinch = null;
    this.momentum = null;
    this.legendHits = [];
    this.onLegendClick = null;
    this.profileCache = new WeakMap();
    this.outcomeCache = new WeakMap();
    this.width = 10;
    this.height = 10;
    this.count = 0;
    this.view = { offset: 0, count: 120 };
    // Blank bar slots kept to the right of the newest candle ("chart shift").
    this.chartShift = 10;
    this.precision = 5;
    this.geom = null;
    this.needsBase = true;
    this.needsOverlay = true;
    this.frame = null;
    this.labelCache = new Map();
    this.heikin = null;
    this.barStepCache = null;

    this.onRenderStats = null;
    this.onDrawingsChange = null;
    this.onViewChange = null;
    this.onToolChange = null;
    this.onDrawingClick = null;

    this.raf =
      typeof requestAnimationFrame === 'function'
        ? (callback) => requestAnimationFrame(callback)
        : (callback) => setTimeout(callback, 16);

    this.bindEvents();
    // Fullscreen, a rotated phone and a dragged window all mean "measure me
    // again": the observer covers layout changes, the listeners cover the rest
    // (fullscreen swaps the viewport without always resizing the parent first).
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      for (const element of [baseCanvas.parentElement, document.documentElement]) {
        if (element) this.resizeObserver.observe(element);
      }
    }
    const watch = globalThis.window;
    watch?.addEventListener?.('resize', () => this.resize());
    watch?.addEventListener?.('orientationchange', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
    watch?.visualViewport?.addEventListener?.('resize', () => this.resize());
    this.resize();
  }

  /* ------------------------------------------------------------ data API */

  setData(rows, meta = {}, { preserveView = false } = {}) {
    const total = rows.length;
    this.times = new Float64Array(total);
    this.open = new Float64Array(total);
    this.high = new Float64Array(total);
    this.low = new Float64Array(total);
    this.close = new Float64Array(total);
    this.volume = new Float64Array(total);

    for (let i = 0; i < total; i++) {
      const row = rows[i];
      this.times[i] = row[0];
      this.open[i] = row[1];
      this.high[i] = row[2];
      this.low[i] = row[3];
      this.close[i] = row[4];
      this.volume[i] = row[5] || 0;
    }

    const previous = this.count;
    this.count = total;
    this.meta = meta || {};
    this.formatters = this.buildFormatters(this.timezone || this.meta.timezone || 'UTC');
    this.precision = this.pickPrecision(total ? this.close[total - 1] : 1, this.meta);
    this.labelCache.clear();
    this.heikin = null;
    this.lastPrice = null;
    this.barStepCache = null;

    if (preserveView && previous > 0) {
      const added = total - previous;
      this.view = { offset: this.view.offset + Math.max(0, added), count: this.view.count };
    } else {
      this.autoView();
      this.manualScale = null;
    }
    // The new series has different bar indices: put every drawing back on the
    // candle it was created on before anything paints it.
    this.syncDrawingAnchors();
    this.invalidate();
  }

  setIndicators(results) {
    this.indicators = (results || []).filter((item) => item && item.ok);
    this.invalidate();
  }

  /** Move the newest candle (and last-price line) to a streamed spot tick. */
  updateSpot(price, time = null) {
    if (!this.count || !Number.isFinite(price)) return false;
    const index = this.count - 1;
    if (time !== null && this.times[index] > time) return false;
    this.close[index] = price;
    this.open[index] = Number.isFinite(this.open[index]) ? this.open[index] : price;
    this.high[index] = Math.max(this.high[index], price);
    this.low[index] = Math.min(this.low[index], price);
    this.lastPrice = price;
    this.precision = this.pickPrecision(price, this.meta);
    this.invalidate();
    return true;
  }

  /** Merge the current session's bars without rebuilding the whole dataset. */
  updateLive(bars, price = null) {
    if (!this.count) return false;
    let changed = false;
    let appended = 0;
    const oldCount = this.count;
    const last = oldCount - 1;

    const write = (index, row) => {
      this.times[index] = row[0];
      this.open[index] = row[1];
      this.high[index] = row[2];
      this.low[index] = row[3];
      this.close[index] = row[4];
      this.volume[index] = row[5] || 0;
      changed = true;
    };

    const append = (row) => {
      const grow = (source, value) => {
        const next = new Float64Array(this.count + 1);
        next.set(source);
        next[this.count] = value;
        return next;
      };
      this.times = grow(this.times, row[0]);
      this.open = grow(this.open, row[1]);
      this.high = grow(this.high, row[2]);
      this.low = grow(this.low, row[3]);
      this.close = grow(this.close, row[4]);
      this.volume = grow(this.volume, row[5] || 0);
      this.count += 1;
      appended += 1;
      changed = true;
    };

    for (const row of bars || []) {
      if (!Array.isArray(row) || row.length < 5) continue;
      if (this.count && row[0] === this.times[this.count - 1]) {
        write(this.count - 1, row);
      } else if (this.count && row[0] > this.times[this.count - 1]) {
        append(row);
      } else {
        for (let i = Math.max(0, this.count - 24); i < this.count; i++) {
          if (this.times[i] === row[0]) {
            write(i, row);
            break;
          }
        }
      }
    }

    if (Number.isFinite(price)) this.lastPrice = price;
    if (!changed && !Number.isFinite(price)) return false;
    if (appended) {
      const gap = this.view.offset + this.view.count - oldCount;
      if (gap >= -0.5) {
        // Follow the new bar while keeping whatever right-hand space was visible.
        this.view.offset = this.clampOffset(this.count - this.view.count + Math.max(0, gap));
      }
      this.heikin = null;
    }
    this.precision = this.pickPrecision(this.close[this.count - 1], this.meta);
    this.invalidate();
    return true;
  }

  setOptions(patch) {
    this.options = { ...this.options, ...patch };
    this.ui = uiColorsFor(this.options.background);
    this.invalidate();
  }

  /** Show or hide the volume strip (driven by the Volume indicator). */
  setVolumeVisible(visible) {
    const next = Boolean(visible);
    if (next === this.volumeVisible) return;
    this.volumeVisible = next;
    this.invalidate();
  }

  setDrawings(list) {
    this.drawings = Array.isArray(list) ? list.filter(Boolean) : [];
    // Drawings arrive anchored to timestamps; resolve them against this data
    // set so a timeframe or range switch cannot slide them onto other bars.
    this.syncDrawingAnchors();
    // A live-data refresh re-sends the same list; keeping the selection means
    // the position you just placed does not drop its handles every minute.
    if (this.selectedId && !this.drawings.some((item) => item.id === this.selectedId)) {
      this.selectedId = null;
    }
    this.reanchorDrawings();
    this.invalidate();
  }

  getDrawings() {
    return this.drawings;
  }

  setTool(tool) {
    this.tool = tool || 'cursor';
    this.pendingDrawing = null;
    this.canvas.style.cursor = this.tool === 'cursor' ? 'crosshair' : 'copy';
    this.onToolChange?.(this.tool);
    this.invalidateOverlay();
  }

  cancelAction() {
    this.pendingDrawing = null;
    this.selectedId = null;
    this.setTool('cursor');
    this.invalidate();
  }

  deleteSelected() {
    if (!this.selectedId) return;
    const selected = this.getDrawing(this.selectedId);
    if (selected?.locked) return;
    this.drawings = this.drawings.filter((item) => item.id !== this.selectedId);
    this.selectedId = null;
    this.emitDrawings();
    this.invalidate();
  }

  removeDrawing(id) {
    const before = this.drawings.length;
    this.drawings = this.drawings.filter((item) => item.id !== id);
    if (this.drawings.length === before) return;
    if (this.selectedId === id) this.selectedId = null;
    this.emitDrawings();
    this.invalidate();
  }

  /** Select a drawing from the object list and flash it on the chart. */
  selectDrawing(id) {
    const drawing = this.getDrawing(id);
    this.selectedId = drawing ? drawing.id : null;
    this.invalidate();
    return Boolean(drawing);
  }

  /** Copy an object plus its settings and place it a few bars to the right. */
  duplicateDrawing(id) {
    const source = this.getDrawing(id);
    if (!source) return null;
    const copy = JSON.parse(JSON.stringify(source));
    copy.id = `drawing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    copy.locked = false;
    copy.p1 = { ...copy.p1, index: copy.p1.index + 4 };
    if (copy.p2) copy.p2 = { ...copy.p2, index: copy.p2.index + 4 };
    this.drawings.push(copy);
    this.selectedId = copy.id;
    this.emitDrawings();
    this.invalidate();
    return copy.id;
  }

  setDrawingLocked(id, locked) {
    const drawing = this.getDrawing(id);
    if (!drawing) return;
    drawing.locked = Boolean(locked);
    this.emitDrawings();
    this.invalidate();
  }

  /** Current zoom, scroll and price scale, for restoring a saved chart view. */
  getViewState() {
    return {
      offset: this.view.offset,
      count: this.view.count,
      manualScale: this.manualScale ? { ...this.manualScale } : null,
    };
  }

  setViewState(view) {
    if (!view || !this.count) return false;
    const count = clamp(
      Number(view.count) || this.view.count,
      MIN_BARS,
      Math.max(MIN_BARS, this.count),
    );
    this.view = { offset: this.clampOffset(Number(view.offset) || 0, count), count };
    const scale = view.manualScale;
    this.manualScale =
      scale && Number.isFinite(scale.min) && Number.isFinite(scale.max) && scale.max > scale.min
        ? { min: scale.min, max: scale.max }
        : null;
    this.invalidate();
    return true;
  }

  clearDrawings() {
    this.drawings = [];
    this.selectedId = null;
    this.pendingDrawing = null;
    this.emitDrawings();
    this.invalidate();
  }

  emitDrawings() {
    // Persist a real timestamp with every anchor before the app saves it, so a
    // position can be mapped back onto any timeframe later.
    this.stampDrawingTimes();
    this.onDrawingsChange?.(this.drawings);
  }

  /* -------------------------------------------------------- drawing time */

  /** Bar index for a time, fractional between bars and beyond the last one. */
  indexAt(time) {
    if (!this.count || !Number.isFinite(time)) return 0;
    const first = this.times[0];
    const lastTime = this.times[this.count - 1];
    const step = this.barStepMs();
    if (time <= first) return (time - first) / step;
    if (time >= lastTime) return this.count - 1 + (time - lastTime) / step;
    let lo = 0;
    let hi = this.count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.times[mid] < time) lo = mid + 1;
      else hi = mid;
    }
    const next = lo;
    const previous = Math.max(0, next - 1);
    const span = this.times[next] - this.times[previous];
    if (span <= 0) return next;
    return previous + clamp((time - this.times[previous]) / span, 0, 1);
  }

  /** Store the bar time on every drawing anchor. */
  stampDrawingTimes() {
    for (const drawing of this.drawings) {
      if (!drawing || !drawing.p1) continue;
      const t1 = this.timeAt(drawing.p1.index);
      if (Number.isFinite(t1)) drawing.p1 = { ...drawing.p1, time: t1 };
      if (drawing.p2) {
        const t2 = this.timeAt(drawing.p2.index);
        if (Number.isFinite(t2)) drawing.p2 = { ...drawing.p2, time: t2 };
      }
      if (drawing.type === 'longpos' || drawing.type === 'shortpos') {
        const end = drawing.p2 && Number.isFinite(drawing.p2.index) ? drawing.p2.index : drawing.p1.index + POSITION_BARS;
        drawing.bars = Math.max(1, Math.round(end - drawing.p1.index));
      }
    }
  }

  /**
   * Map every drawing back onto the current bars by time. Called after a data
   * load, which is what lets a position survive a timeframe switch: the bar
   * index is rebuilt, the price and the time stay put.
   */
  reanchorDrawings() {
    if (!this.count) return;
    for (const drawing of this.drawings) {
      if (!drawing || !drawing.p1) continue;
      if (Number.isFinite(drawing.p1.time)) {
        drawing.p1 = { ...drawing.p1, index: this.indexAt(drawing.p1.time) };
      } else if (Number.isFinite(drawing.p1.index)) {
        const time = this.timeAt(drawing.p1.index);
        if (Number.isFinite(time)) drawing.p1 = { ...drawing.p1, time };
      }
      if (drawing.p2) {
        if (Number.isFinite(drawing.p2.time)) {
          drawing.p2 = { ...drawing.p2, index: this.indexAt(drawing.p2.time) };
        } else if (Number.isFinite(drawing.p2.index)) {
          const time = this.timeAt(drawing.p2.index);
          if (Number.isFinite(time)) drawing.p2 = { ...drawing.p2, time };
        }
      }
      if (drawing.type === 'longpos' || drawing.type === 'shortpos') {
        // A position is owned by its time anchor, but it must never fall off
        // the chart when the timeframe or the loaded range changes. Keep its
        // planned width and pin the entry to the bars we actually have; the
        // drawing pass puts it at the nearest edge when its time is outside
        // the visible window.
        const width =
          Number.isFinite(drawing.bars) && drawing.bars >= 2
            ? Math.round(drawing.bars)
            : clamp(
                Math.round(
                  (drawing.p2 && Number.isFinite(drawing.p2.index) ? drawing.p2.index : drawing.p1.index + POSITION_BARS) -
                    drawing.p1.index,
                ),
                2,
                240,
              );
        drawing.bars = width;
        drawing.p1 = { ...drawing.p1, index: clamp(drawing.p1.index, 0, this.count - 1) };
        drawing.p2 = { ...drawing.p2, index: drawing.p1.index + width };
      }
    }
  }

  /** Choose the display time zone for axes, crosshair and the clock. */
  setTimezone(timezone) {
    const next = timezone || 'UTC';
    if (next === this.timezone && this.formatters) return;
    this.timezone = next;
    this.formatters = this.buildFormatters(next);
    this.labelCache.clear();
    this.invalidate();
  }

  autoView() {
    if (!this.count) {
      this.view = { offset: 0, count: 120 };
      return;
    }
    const visible = Math.min(this.count, 190);
    const maxStart = this.count - visible;
    this.view = {
      offset: maxStart > 0 ? this.clampOffset(maxStart + this.chartShift, visible) : 0,
      count: visible,
    };
  }

  /** Chart shift: how many empty bar slots sit right of the newest candle. */
  setChartShift(bars) {
    const next = clamp(Math.round(Number(bars) || 0), 0, 60);
    if (next === this.chartShift) return;
    const total = this.count;
    const wasPinned = total
      ? Math.abs(this.view.offset + this.view.count - total - this.chartShift) < 1.5
      : true;
    this.chartShift = next;
    if (total) {
      // Keep the newest candle at the same distance from the right edge unless
      // the user has scrolled away from it, in which case leave the view put.
      const offset = wasPinned
        ? this.view.count >= total
          ? 0
          : Math.max(0, total - this.view.count + next)
        : this.view.offset;
      this.view = { offset: this.clampOffset(offset, this.view.count), count: this.view.count };
    }
    this.invalidate();
  }

  /**
   * Empty space is allowed on both sides: the view may scroll until only
   * MIN_BARS of data remain visible at either edge. This removes the old
   * "you can only pan to the newest candle" limit while still keeping some
   * real data on screen.
   */
  minOffset(total = this.count, count = this.view.count) {
    if (!total) return 0;
    return -Math.max(0, Math.min(count, total) - MIN_BARS);
  }

  maxOffset(total = this.count, count = this.view.count) {
    if (!total) return 0;
    return Math.max(0, total - Math.min(Math.max(MIN_BARS, 1), count));
  }

  clampOffset(offset, count = this.view.count) {
    return clamp(offset, this.minOffset(this.count, count), this.maxOffset(this.count, count));
  }

  resetView() {
    this.autoView();
    this.manualScale = null;
    this.invalidate();
  }

  resetPriceScale() {
    this.manualScale = null;
    this.invalidate();
  }

  pickPrecision(price, meta = {}) {
    // Every price level is shown at five decimal places.
    return 5;
  }

  buildFormatters(timezone) {
    const safe = (options) => {
      try {
        return new Intl.DateTimeFormat('en-US', { timeZone: timezone, ...options });
      } catch {
        return new Intl.DateTimeFormat('en-US', options);
      }
    };
    return {
      time: safe({ hour: '2-digit', minute: '2-digit', hour12: false }),
      day: safe({ month: 'short', day: 'numeric' }),
      dayYear: safe({ month: 'short', day: 'numeric', year: 'numeric' }),
      month: safe({ month: 'short', year: '2-digit' }),
      full: safe({
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      dayKey: safe({ year: 'numeric', month: '2-digit', day: '2-digit' }),
    };
  }

  formatCached(kind, time) {
    const key = `${kind}|${time}`;
    const cached = this.labelCache.get(key);
    if (cached) return cached;
    const formatter = this.formatters?.[kind] || this.formatters?.time;
    const value = formatter ? formatter.format(time) : '';
    if (this.labelCache.size > 6000) this.labelCache.clear();
    this.labelCache.set(key, value);
    return value;
  }

  isIntraday() {
    return ['1m', '5m', '15m', '30m', '1h'].includes(this.meta.interval);
  }

  priceLabel(value, digits = this.precision) {
    if (!Number.isFinite(value)) return '—';
    return numberFormat(digits).format(value);
  }

  /* --------------------------------------------------------------- layout */

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const width = Math.max(120, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    // ResizeObserver fires a burst of callbacks while a window is dragged or
    // goes fullscreen; repainting the whole chart for an unchanged size is what
    // made the app feel like it had hung, so identical measurements bail out.
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    for (const canvas of [this.canvas, this.overlay]) {
      canvas.width = Math.floor(this.width * dpr);
      canvas.height = Math.floor(this.height * dpr);
      canvas.style.width = `${this.width}px`;
      canvas.style.height = `${this.height}px`;
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.invalidate();
  }

  layout() {
    const padLeft = 38;
    const digits = Number.isFinite(this.precision) ? this.precision : 5;
    const sample = Number.isFinite(this.lastPrice)
      ? this.lastPrice
      : this.count
        ? this.close[this.count - 1]
        : 0;
    const sampleText = numberFormat(digits).format(Number.isFinite(sample) ? sample : 0);
    const padRight = clamp(Math.ceil(sampleText.length * 6.6) + 16, 72, 150);
    const padTop = 8;
    const padBottom = 24;
    const plotLeft = padLeft;
    const plotRight = Math.max(plotLeft + 20, this.width - padRight);
    const usableWidth = plotRight - plotLeft;
    const plotHeight = Math.max(20, this.height - padTop - padBottom);
    const separate = this.indicators.filter((item) => item.pane === 'separate').slice(0, MAX_PANES);
    const gap = 6;
    const paneHeight = separate.length ? clamp(plotHeight * 0.18, 50, 110) : 0;
    const priceHeight = Math.max(70, plotHeight - separate.length * (paneHeight + gap));
    const volumeHeight = this.volumeVisible ? Math.min(priceHeight * 0.17, 84) : 0;
    const candleHeight = priceHeight - volumeHeight - (volumeHeight ? 6 : 0);
    const candleRect = { x: plotLeft, y: padTop, w: usableWidth, h: candleHeight };
    const volumeRect = {
      x: plotLeft,
      y: padTop + candleHeight + (volumeHeight ? 6 : 0),
      w: usableWidth,
      h: volumeHeight,
    };
    const separateRect = [];
    let y = padTop + priceHeight + gap;
    for (let i = 0; i < separate.length; i++) {
      separateRect.push({ x: plotLeft, y, w: usableWidth, h: paneHeight });
      y += paneHeight + gap;
    }
    return {
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotLeft,
      plotRight,
      usableWidth,
      plotHeight,
      candleRect,
      volumeRect,
      separateRect,
      separate,
      priceHeight,
    };
  }

  visible() {
    const total = this.count;
    const count = clamp(this.view.count, Math.min(MIN_BARS, total), Math.max(MIN_BARS, total));
    const offset = this.clampOffset(this.view.offset, count);
    this.view = { offset, count };
    return {
      offset,
      count,
      start: Math.max(0, Math.floor(offset)),
      end: Math.min(total, Math.ceil(offset + count)),
    };
  }

  priceExtent(start, end) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = start; i < end; i++) {
      if (this.low[i] < min) min = this.low[i];
      if (this.high[i] > max) max = this.high[i];
    }
    for (const indicator of this.indicators) {
      if (indicator.pane === 'separate') continue;
      for (const plot of indicator.plots) {
        if (plot.type === 'histogram') continue;
        for (let i = start; i < end; i++) {
          const value = plot.values[i];
          if (value == null) continue;
          if (value < min) min = value;
          if (value > max) max = value;
        }
      }
    }
        if (Number.isFinite(this.lastPrice)) {
      min = Math.min(min, this.lastPrice);
      max = Math.max(max, this.lastPrice);
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 };
    if (min === max) {
      min -= 1;
      max += 1;
    }

    const padding = (max - min) * 0.07;
    return { min: min - padding, max: max + padding };
  }

  paneExtent(indicator) {
    let min = Infinity;
    let max = -Infinity;
    for (const plot of indicator.plots) {
      if (plot.type === 'histogram') continue;
      for (let i = 0; i < plot.values.length; i++) {
        const value = plot.values[i];
        if (value == null) continue;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    if (indicator.plots.some((plot) => plot.type === 'histogram')) {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }
    for (const level of indicator.levels || []) {
      min = Math.min(min, level.value);
      max = Math.max(max, level.value);
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 };
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const padding = (max - min) * 0.1;
    return { min: min - padding, max: max + padding };
  }

  axisScale(extent, top, height) {
    const useLog = this.options.logScale && extent.min > 0;
    if (useLog) {
      const logMin = Math.log(extent.min);
      const logMax = Math.log(extent.max);
      return {
        toY: (price) =>
          top + ((logMax - Math.log(Math.max(price, extent.min * 1e-6))) / (logMax - logMin)) * height,
        toPrice: (y) => Math.exp(logMax - ((y - top) / height) * (logMax - logMin)),
      };
    }
    return {
      toY: (price) => top + ((extent.max - price) / (extent.max - extent.min)) * height,
      toPrice: (y) => extent.max - ((y - top) / height) * (extent.max - extent.min),
    };
  }

  heikinArrays() {
    if (this.heikin) return this.heikin;
    const n = this.count;
    const open = new Float64Array(n);
    const high = new Float64Array(n);
    const low = new Float64Array(n);
    const close = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const closeValue = (this.open[i] + this.high[i] + this.low[i] + this.close[i]) / 4;
      const openValue = i === 0 ? (this.open[i] + this.close[i]) / 2 : (open[i - 1] + close[i - 1]) / 2;
      open[i] = openValue;
      close[i] = closeValue;
      high[i] = Math.max(this.high[i], openValue, closeValue);
      low[i] = Math.min(this.low[i], openValue, closeValue);
    }
    this.heikin = { open, high, low, close };
    return this.heikin;
  }

  /* -------------------------------------------------------------- rendering */

  invalidate() {
    this.needsBase = true;
    this.needsOverlay = true;
    // Lets the app remember zoom, scroll and price scale across refreshes.
    this.onViewChange?.();
    this.schedule();
  }

  invalidateOverlay() {
    this.needsOverlay = true;
    this.schedule();
  }

  schedule() {
    if (this.frame) return;
    this.frame = this.raf(() => {
      this.frame = null;
      this.flush();
    });
  }

  flush() {
    if (this.needsBase) {
      this.needsBase = false;
      this.drawBase();
      this.needsOverlay = true;
    }
    if (this.needsOverlay) {
      this.needsOverlay = false;
      this.drawOverlay();
    }
  }

  drawBase() {
    const started = performance.now();
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.options.background;
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.count) {
      ctx.fillStyle = this.ui.base;
      ctx.font = '13px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No data', this.width / 2, this.height / 2);
      this.geom = null;
      this.onRenderStats?.({ ms: performance.now() - started, bars: 0, indicators: this.indicators.length });
      return;
    }

    const layout = this.layout();
    const { start, end, offset, count } = this.visible();
    if (end <= start) return;

    const extent = this.manualScale
      ? { min: this.manualScale.min, max: this.manualScale.max }
      : this.priceExtent(start, end);
    const scale = this.axisScale(extent, layout.candleRect.y, layout.candleRect.h);
    const xOf = (index) => layout.plotLeft + layout.usableWidth * ((index - offset + 0.5) / count);
    const barWidth = layout.usableWidth / count;

    let volumeMax = 0;
    for (let i = start; i < end; i++) volumeMax = Math.max(volumeMax, this.volume[i]);
    if (!volumeMax) volumeMax = 1;

    this.geom = {
      layout,
      xOf,
      toY: scale.toY,
      toPrice: scale.toPrice,
      extent,
      start,
      end,
      offset,
      count,
      barWidth,
      volumeMax,
      // Computed once per static repaint so the crosshair layer stays cheap.
      paneExtents: layout.separate.map((indicator) => this.paneExtent(indicator)),
    };

    if (this.options.showGrid) this.drawGrid(ctx, this.geom);
    this.drawIndicatorShapes(ctx, this.geom, 'back');
    if (this.volumeVisible) this.drawVolume(ctx, this.geom);
    this.drawPriceSeries(ctx, this.geom);
    this.drawOverlays(ctx, this.geom);
    this.drawMarkers(ctx, this.geom);
    this.drawIndicatorShapes(ctx, this.geom, 'front');
    this.drawSeparatePanes(ctx, this.geom);
    this.drawAxes(ctx, this.geom);
    this.drawLastPrice(ctx, this.geom);
    this.drawDrawings(ctx, this.geom);

    this.onRenderStats?.({
      ms: performance.now() - started,
      bars: end - start,
      indicators: this.indicators.length,
    });
  }

  drawGrid(ctx, geom) {
    const { layout, extent, toY, start, end } = geom;
    // One line every ~26 px rather than every ~52: the axis then shows the
    // levels between the round hundreds (3652.1, 3652.2 ...) instead of only
    // the ones that happen to end in zero.
    const step = niceStep(extent.max - extent.min, clamp(layout.candleRect.h / 26, 6, 40));
    const digits = this.precision;
    ctx.font = '11px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.options.gridColor;

    // One path for every horizontal line, one for every vertical line: two
    // strokes per frame instead of two per gridline.
    const format = numberFormat(digits);
    const first = Math.ceil(extent.min / step) * step;
    const paneBottom = this.lastPaneBottom(layout);
    ctx.beginPath();
    for (let price = first; price <= extent.max; price += step) {
      const y = Math.round(toY(price)) + 0.5;
      if (y < layout.candleRect.y - 1 || y > layout.candleRect.y + layout.candleRect.h + 1) continue;
      ctx.moveTo(layout.plotLeft, y);
      ctx.lineTo(layout.plotRight, y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (const index of this.timeTicks(geom)) {
      const x = Math.round(geom.xOf(index)) + 0.5;
      ctx.moveTo(x, layout.padTop);
      ctx.lineTo(x, paneBottom);
    }
    ctx.stroke();

    // The last-price badge owns its band of the axis, so grid labels that would
    // collide with it are dropped - the same culling TradingView does.
    const lastValue = Number.isFinite(this.lastPrice)
      ? this.lastPrice
      : this.count
        ? this.close[this.count - 1]
        : null;
    const lastY = Number.isFinite(lastValue) ? toY(lastValue) : null;
    const drawingTags = this.positionTagYs(geom);
    ctx.fillStyle = this.ui.base;
    for (let price = first; price <= extent.max; price += step) {
      const y = Math.round(toY(price)) + 0.5;
      if (y < layout.candleRect.y - 1 || y > layout.candleRect.y + layout.candleRect.h + 1) continue;
      if (lastY != null && Math.abs(y - lastY) < 13) continue;
      if (drawingTags.some((tagY) => Math.abs(tagY - y) < 11)) continue;
      ctx.fillText(format.format(price), this.width - 8, y);
    }
  }

  lastPaneBottom(layout) {
    if (!layout.separateRect.length) return layout.candleRect.y + layout.candleRect.h;
    const last = layout.separateRect[layout.separateRect.length - 1];
    return last.y + last.h;
  }

  timeTicks(geom) {
    const stride = Math.max(1, Math.ceil(84 / Math.max(geom.barWidth, 1)));
    const ticks = [];
    for (let index = geom.start; index < geom.end; index += stride) ticks.push(index);
    return ticks;
  }

  drawVolume(ctx, geom) {
    const rect = geom.layout.volumeRect;
    if (!rect.h) return;
    const bodyWidth = Math.max(1, geom.barWidth * 0.64);
    // Two batched paths (up/down) keep 190 bars at two fills per frame.
    const columns = [[], []];
    const scale = rect.h - 2;
    for (let i = geom.start; i < geom.end; i++) {
      const height = (this.volume[i] / geom.volumeMax) * scale;
      columns[this.close[i] >= this.open[i] ? 0 : 1].push(
        geom.xOf(i) - bodyWidth / 2,
        rect.y + rect.h - height,
        Math.max(1, height),
      );
    }
    const fills = [withAlpha(this.options.upColor, 0.45), withAlpha(this.options.downColor, 0.45)];
    for (let side = 0; side < 2; side++) {
      const list = columns[side];
      if (!list.length) continue;
      ctx.fillStyle = fills[side];
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 3) ctx.rect(list[i], list[i + 1], bodyWidth, list[i + 2]);
      ctx.fill();
    }
    ctx.fillStyle = this.options.gridColor;
    ctx.fillRect(rect.x, rect.y - 4, rect.w, 1);
    ctx.fillStyle = this.ui.base;
    ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`VOL ${formatCompact(geom.volumeMax)}`, rect.x + 6, rect.y + 2);
  }

  drawPriceSeries(ctx, geom) {
    const { layout, start, end } = geom;
    const type = this.options.chartType;
    const rect = layout.candleRect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    if (type === 'line' || type === 'area') {
      this.drawCloseLine(ctx, geom, type === 'area');
      ctx.restore();
      return;
    }

    const source =
      type === 'heikin'
        ? this.heikinArrays()
        : { open: this.open, high: this.high, low: this.low, close: this.close };

    // TradingView-style candle styling: body, border and wick each get their
    // own up/down colour, and borders/wicks can be switched off entirely.
    const upBody = this.options.upColor;
    const downBody = this.options.downColor;
    const upBorder = this.options.upBorderColor || upBody;
    const downBorder = this.options.downBorderColor || downBody;
    const upWick = this.options.upWickColor || upBorder;
    const downWick = this.options.downWickColor || downBorder;
    const borderVisible = this.options.borderVisible !== false;
    const wickVisible = this.options.wickVisible !== false;

    if (type === 'bars') {
      const tick = Math.max(2, Math.min(5, geom.barWidth * 0.35));
      ctx.lineWidth = 1;
      for (let i = start; i < end; i++) {
        const up = source.close[i] >= source.open[i];
        ctx.strokeStyle = borderVisible
          ? up ? upBorder : downBorder
          : wickVisible
            ? up ? upWick : downWick
            : up ? upBody : downBody;
        const x = Math.round(geom.xOf(i)) + 0.5;
        const highY = geom.toY(source.high[i]);
        const lowY = geom.toY(source.low[i]);
        const openY = geom.toY(source.open[i]);
        const closeY = geom.toY(source.close[i]);
        ctx.beginPath();
        if (wickVisible) {
          ctx.moveTo(x, highY);
          ctx.lineTo(x, lowY);
        }
        ctx.moveTo(x - tick, openY);
        ctx.lineTo(x, openY);
        ctx.moveTo(x, closeY);
        ctx.lineTo(x + tick, closeY);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Odd widths only: an even body has no centre pixel, so a 1px wick could
    // not sit in the middle of it and the candle looked lopsided.
    const bodyWidth = Math.max(1, Math.round((geom.barWidth * 0.7 - 1) / 2) * 2 + 1);
    // Below about a pixel and a half per bar there is no room for a body, so
    // each bar collapses to its high-low column, exactly what TradingView does
    // when you zoom out. Without this the minimum-height body dominated and
    // the bars read as one-sided.
    const columns = geom.barWidth < 1.5;
    const wicks = { up: [], down: [] };
    // Flat [left, top, width, height] quads per side so 190 bars need two
    // fills and at most two strokes instead of one call per candle.
    const bodies = { up: [], down: [] };
    for (let i = start; i < end; i++) {
      const up = source.close[i] >= source.open[i];
      const side = up ? 'up' : 'down';
      // Body and wick share one integer column. Rounding them separately put
      // the wick a pixel to the right of a 1px body on fractional positions,
      // which is the lopsided look when zoomed out a little.
      const column = Math.round(geom.xOf(i));
      const highY = geom.toY(source.high[i]);
      const lowY = geom.toY(source.low[i]);
      if (columns) {
        wicks[side].push(column + 0.5, highY, lowY);
        continue;
      }
      const openY = geom.toY(source.open[i]);
      const closeY = geom.toY(source.close[i]);
      const left = column - Math.floor((bodyWidth - 1) / 2);
      const top = Math.round(Math.min(openY, closeY));
      const height = Math.max(1, Math.round(Math.abs(closeY - openY)));
      bodies[side].push(left, top, bodyWidth, height);
      if (wickVisible) {
        wicks[side].push(left + Math.floor((bodyWidth - 1) / 2) + 0.5, highY, lowY);
      }
    }

    // Wicks sit behind the bodies so a differently coloured wick never draws
    // a line through the candle body.
    if (wickVisible || columns) {
      for (const side of ['up', 'down']) {
        const list = wicks[side];
        if (!list.length) continue;
        ctx.strokeStyle = columns
          ? side === 'up'
            ? upBody
            : downBody
          : side === 'up'
            ? upWick
            : downWick;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 3) {
          ctx.moveTo(list[i], list[i + 1]);
          ctx.lineTo(list[i], list[i + 2]);
        }
        ctx.stroke();
      }
    }

    for (const side of ['up', 'down']) {
      const list = bodies[side];
      if (!list.length) continue;
      ctx.fillStyle = type === 'hollow' ? this.options.background : side === 'up' ? upBody : downBody;
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 4) {
        ctx.rect(list[i], list[i + 1], list[i + 2], list[i + 3]);
      }
      ctx.fill();
    }

    if (borderVisible) {
      for (const side of ['up', 'down']) {
        const list = bodies[side];
        if (!list.length) continue;
        ctx.strokeStyle = side === 'up' ? upBorder : downBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        let any = false;
        for (let i = 0; i < list.length; i += 4) {
          const width = list[i + 2];
          const height = list[i + 3];
          if (width < 3 || height < 2) continue;
          ctx.rect(list[i] + 0.5, list[i + 1] + 0.5, width - 1, height - 1);
          any = true;
        }
        if (any) ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawCloseLine(ctx, geom, filled) {
    const { layout, start, end } = geom;
    const bottom = layout.candleRect.y + layout.candleRect.h;
    ctx.beginPath();
    let started = false;
    for (let i = start; i < end; i++) {
      const x = geom.xOf(i);
      const y = geom.toY(this.close[i]);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = this.options.lineColor;
    ctx.stroke();
    if (!filled) return;
    ctx.lineTo(geom.xOf(end - 1), bottom);
    ctx.lineTo(geom.xOf(start), bottom);
    ctx.closePath();
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = this.options.lineColor;
    ctx.fill();
    ctx.restore();
  }

  /** Session backgrounds, liquidity boxes, segment lines and price labels. */
  drawIndicatorShapes(ctx, geom, phase = 'back') {
    const rect = geom.layout.candleRect;
    const overlays = this.indicators.filter((item) => item.pane !== 'separate');
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    if (phase === 'back') {
      for (const indicator of overlays) {
        for (const zone of indicator.boxes || []) {
          const left = geom.xOf(zone.x1);
          const right = geom.xOf(zone.x2);
          if (right < rect.x || left > rect.x + rect.w) continue;
          const top = geom.toY(zone.top);
          const bottom = geom.toY(zone.bottom);
          if (bottom < rect.y || top > rect.y + rect.h) continue;
          const drawX = Math.max(rect.x, left - geom.barWidth / 2);
          const drawW = Math.min(rect.x + rect.w, right + geom.barWidth / 2) - drawX;
          const drawY = Math.max(rect.y, Math.min(top, bottom));
          const drawH = Math.min(rect.y + rect.h, Math.max(top, bottom)) - drawY;
          if (drawW <= 0 || drawH <= 0) continue;
          ctx.fillStyle = withAlpha(zone.color || '#2962ff', zone.opacity ?? 0.15);
          ctx.fillRect(drawX, drawY, drawW, drawH);
          if (zone.border) {
            ctx.strokeStyle = withAlpha(zone.border, zone.borderOpacity ?? 0.8);
            ctx.lineWidth = zone.borderWidth || 1;
            ctx.strokeRect(drawX + 0.5, drawY + 0.5, drawW - 1, drawH - 1);
          }
        }

        for (const line of indicator.lines || []) {
          const x1 = geom.xOf(line.x1);
          const y1 = geom.toY(line.y1);
          const x2 = geom.xOf(line.x2);
          const y2 = geom.toY(line.y2);
          if (Math.max(x1, x2) < rect.x || Math.min(x1, x2) > rect.x + rect.w) continue;
          ctx.strokeStyle = line.color || '#787b86';
          ctx.lineWidth = line.width || 1;
          ctx.setLineDash(line.dash || []);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    } else {
      for (const indicator of overlays) {
        for (const label of indicator.labels || []) {
          const x = geom.xOf(label.x);
          const y = geom.toY(label.y);
          if (x < rect.x - 80 || x > rect.x + rect.w + 80) continue;
          if (y < rect.y || y > rect.y + rect.h) continue;
          const size = label.size || 10;
          ctx.font = `${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
          ctx.textAlign = label.align === 'left' ? 'left' : label.align === 'center' ? 'center' : 'right';
          ctx.textBaseline = 'middle';
          const lines = String(label.text ?? '').split('\n');
          const lineHeight = size + 3;
          const total = lineHeight * lines.length;
          let top = y - total / 2;
          if (label.background) {
            let width = 0;
            for (const row of lines) width = Math.max(width, ctx.measureText(row).width);
            const bx = ctx.textAlign === 'left' ? x - 3 : ctx.textAlign === 'center' ? x - width / 2 - 4 : x - width - 4;
            ctx.fillStyle = label.background;
            ctx.fillRect(bx, top - 2, width + 8, total + 4);
          }
          ctx.fillStyle = label.color || '#dfe4ee';
          for (const row of lines) {
            ctx.fillText(row, x, top + lineHeight / 2);
            top += lineHeight;
          }
        }
      }
    }
    ctx.restore();
  }

  drawOverlays(ctx, geom) {
    const rect = geom.layout.candleRect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    for (const indicator of this.indicators) {
      if (indicator.pane === 'separate') continue;
      for (const level of indicator.levels || []) {
        const y = Math.round(geom.toY(level.value)) + 0.5;
        if (y < rect.y || y > rect.y + rect.h) continue;
        ctx.strokeStyle = level.color;
        ctx.setLineDash(level.dash || []);
        ctx.beginPath();
        ctx.moveTo(rect.x, y);
        ctx.lineTo(geom.layout.plotRight, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const plot of indicator.plots) {
        this.drawSeries(ctx, plot, rect, geom.toY, geom, geom.toY(0));
      }
    }
    ctx.restore();
  }

  drawSeries(ctx, plot, rect, toY, geom, baselineY) {
    const from = Math.max(0, geom.start);
    const to = Math.min(plot.values.length, geom.end);

    if (plot.type === 'histogram') {
      const barWidth = Math.max(1, geom.barWidth * 0.62);
      for (let i = from; i < to; i++) {
        const value = plot.values[i];
        if (value == null) continue;
        const y = toY(value);
        ctx.fillStyle = value >= 0 ? plot.colorUp : plot.colorDown;
        ctx.fillRect(geom.xOf(i) - barWidth / 2, Math.min(y, baselineY), barWidth, Math.max(1, Math.abs(baselineY - y)));
      }
      return;
    }

    ctx.beginPath();
    let started = false;
    for (let i = from; i < to; i++) {
      const value = plot.values[i];
      if (value == null) {
        started = false;
        continue;
      }
      const x = geom.xOf(i);
      const y = toY(value);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }

    if (plot.type === 'area') {
      ctx.lineWidth = plot.width;
      ctx.strokeStyle = plot.color;
      ctx.stroke();
      ctx.lineTo(geom.xOf(to - 1), rect.y + rect.h);
      ctx.lineTo(geom.xOf(from), rect.y + rect.h);
      ctx.closePath();
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = plot.color;
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.lineWidth = plot.width;
    ctx.strokeStyle = plot.color;
    if (plot.dash) ctx.setLineDash(plot.dash);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawMarkers(ctx, geom) {
    const rect = geom.layout.candleRect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    ctx.font = '9px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const indicator of this.indicators) {
      if (indicator.pane === 'separate') continue;
      for (const marker of indicator.markers || []) {
        if (marker.index < geom.start || marker.index >= geom.end) continue;
        const candle = {
          high: this.high[marker.index],
          low: this.low[marker.index],
        };
        const anchor = marker.price ?? (marker.position === 'below' ? candle.low : candle.high);
        const x = geom.xOf(marker.index);
        const y = geom.toY(anchor) + (marker.position === 'below' ? 9 : -9);
        const direction = marker.position === 'below' ? 1 : -1;
        ctx.fillStyle = marker.color;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y - direction * 6);
        ctx.lineTo(x + 4, y - direction * 6);
        ctx.closePath();
        ctx.fill();
        if (marker.text) {
          ctx.fillStyle = marker.color;
          ctx.fillText(marker.text, x, y + direction * 10);
        }
      }
    }
    ctx.restore();
  }

  drawSeparatePanes(ctx, geom) {
    const layout = geom.layout;
    for (let p = 0; p < layout.separate.length; p++) {
      const indicator = layout.separate[p];
      const rect = layout.separateRect[p];
      const extent = geom.paneExtents[p] || this.paneExtent(indicator);
      const scale = this.axisScale(extent, rect.y, rect.h);
      const zeroY = extent.min <= 0 && extent.max >= 0 ? scale.toY(0) : rect.y + rect.h;
      const step = niceStep(extent.max - extent.min, clamp(rect.h / 48, 2, 4));
      const digits = clamp(
        Number.isFinite(indicator.precision) ? indicator.precision : 2,
        digitsForStep(step),
        8,
      );

      ctx.fillStyle = this.options.gridColor;
      ctx.fillRect(rect.x, rect.y - 3, rect.w, 1);

      ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.strokeStyle = this.options.gridColor;
      const first = Math.ceil(extent.min / step) * step;
      for (let value = first; value <= extent.max; value += step) {
        const y = Math.round(scale.toY(value)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(rect.x, y);
        ctx.lineTo(geom.layout.plotRight, y);
        ctx.stroke();
        ctx.fillStyle = this.ui.base;
        ctx.fillText(this.priceLabel(value, digits), this.width - 8, y);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      for (const level of indicator.levels || []) {
        if (level.value < extent.min || level.value > extent.max) continue;
        const y = Math.round(scale.toY(level.value)) + 0.5;
        ctx.strokeStyle = level.color;
        ctx.setLineDash(level.dash || []);
        ctx.beginPath();
        ctx.moveTo(rect.x, y);
        ctx.lineTo(geom.layout.plotRight, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (const plot of indicator.plots) {
        this.drawSeries(ctx, plot, rect, scale.toY, geom, zeroY);
      }
      ctx.restore();

      let tagOffset = 0;
      for (const plot of indicator.plots) {
        if (plot.type === 'histogram') continue;
        for (let i = geom.end - 1; i >= geom.start; i--) {
          const value = plot.values[i];
          if (value == null) continue;
          ctx.fillStyle = plot.color;
          ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'left';
          const y = clamp(scale.toY(value) + tagOffset, rect.y + 8, rect.y + rect.h - 8);
          ctx.fillText(this.priceLabel(value, digits), geom.layout.plotRight + 6, y);
          tagOffset += 11;
          break;
        }
      }
    }
  }

  drawAxes(ctx, geom) {
    const layout = geom.layout;
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(layout.plotRight, 0, 1, this.height);
    ctx.fillRect(0, this.height - layout.padBottom, this.width, 1);

    const ticks = this.timeTicks(geom);
    const intraday = this.isIntraday();
    ctx.font = '11px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.ui.base;

    let lastDay = null;
    for (const index of ticks) {
      const x = geom.xOf(index);
      if (x < layout.plotLeft + 22 || x > layout.plotRight - 22) continue;
      let label;
      if (this.meta.interval === '1wk' || this.meta.interval === '1mo') {
        label = this.formatCached('month', this.times[index]);
      } else if (intraday) {
        const day = this.formatCached('dayKey', this.times[index]);
        label = day !== lastDay ? this.formatCached('day', this.times[index]) : this.formatCached('time', this.times[index]);
        lastDay = day;
      } else {
        label = this.formatCached('day', this.times[index]);
      }
      ctx.fillText(label, x, this.height - layout.padBottom / 2);
    }
  }

  drawLastPrice(ctx, geom) {
    const index = this.count - 1;
    if (index < 0) return;
    const price = Number.isFinite(this.lastPrice) ? this.lastPrice : this.close[index];
    const y = geom.toY(price);
    const rect = geom.layout.candleRect;
    if (y < rect.y || y > rect.y + rect.h) return;
    const up = this.close[index] >= this.open[index];
    const colour = up ? this.options.upColor : this.options.downColor;
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(geom.layout.plotLeft, Math.round(y) + 0.5);
    ctx.lineTo(geom.layout.plotRight, Math.round(y) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    const text = this.priceLabel(price);
    ctx.font = '11px ui-sans-serif, system-ui, -apple-system, sans-serif';
    const boxWidth = Math.min(geom.layout.padRight - 2, Math.max(40, ctx.measureText(text).width + 12));
    ctx.fillStyle = colour;
    ctx.fillRect(geom.layout.plotRight + 1, y - 9, boxWidth, 18);
    ctx.fillStyle = '#0f131a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, geom.layout.plotRight + 1 + boxWidth / 2, y);
  }

  /* -------------------------------------------------------------- drawings */

  drawDrawings(ctx, geom) {
    if (!this.drawings.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      geom.layout.plotLeft,
      geom.layout.padTop,
      geom.layout.plotRight - geom.layout.plotLeft,
      this.lastPaneBottom(geom.layout) - geom.layout.padTop,
    );
    ctx.clip();
    for (const drawing of this.drawings) {
      this.drawDrawing(ctx, drawing, geom, drawing.id === this.selectedId);
    }
    ctx.restore();
    // The price-scale markers of a position live outside the plot clip.
    this.drawDrawingScaleTags(ctx, geom);
  }

  /** Y positions that a position tool will paint a scale tag on. */
  positionTagYs(geom) {
    const ys = [];
    for (const drawing of this.drawings) {
      if (drawing.type !== 'longpos' && drawing.type !== 'shortpos') continue;
      const levels = this.positionLevels(drawing);
      if (!levels) continue;
      for (const value of [levels.entry, levels.target, levels.stop]) {
        const y = geom.toY(value);
        if (Number.isFinite(y)) ys.push(y);
      }
    }
    return ys;
  }

  drawDrawingScaleTags(ctx, geom) {
    const { layout } = geom;
    const lastY = Number.isFinite(this.lastPrice) ? geom.toY(this.lastPrice) : null;
    for (const drawing of this.drawings) {
      if (drawing.type !== 'longpos' && drawing.type !== 'shortpos') continue;
      const levels = this.positionLevels(drawing);
      if (!levels) continue;
      const settings = drawing.settings || {};
      if (settings.showLabels === false) continue;
      const placed = [];
      for (const [value, colour, key] of [
        [levels.entry, settings.entryColor || this.ui.strong, 'entry'],
        [levels.target, settings.profitColor || this.options.upColor, 'target'],
        [levels.stop, settings.lossColor || this.options.downColor, 'stop'],
      ]) {
        const y = geom.toY(value);
        if (!Number.isFinite(y) || y < layout.candleRect.y || y > layout.candleRect.y + layout.candleRect.h) {
          continue;
        }
        if (lastY != null && Math.abs(lastY - y) < 14) continue;
        if (placed.some((other) => Math.abs(other - y) < 13)) continue;
        placed.push(y);
        this.axisTag(ctx, geom, y, this.priceLabel(value), colour);
      }
    }
  }

  drawDrawing(ctx, drawing, geom, selected) {
    const { xOf, toY } = geom;
    const style = drawingStyle(drawing);
    // Selection keeps the object's own colour and shows grips, so a line never
    // turns invisible against a light chart background when it is tapped.
    const colour = selected ? '#ffffff' : style.color;
    const handleColour = this.ui.strong;
    const x1 = xOf(this.anchorIndex(drawing.p1));
    const y1 = toY(drawing.p1.price);
    const p2 = drawing.p2 || drawing.p1;
    const x2 = xOf(this.anchorIndex(p2));
    const y2 = toY(p2.price);
    ctx.lineWidth = selected ? style.width + 0.6 : style.width;
    ctx.strokeStyle = colour;
    ctx.fillStyle = withAlpha(style.color, 0.08);

    if (drawing.type === 'hline') {
      // Straight lines are continuous by default, like TradingView's horizontal
      // line; the object dialog can still switch the style to dashed or dotted.
      ctx.setLineDash(style.dash);
      ctx.beginPath();
      ctx.moveTo(geom.layout.plotLeft, y1);
      ctx.lineTo(geom.layout.plotRight, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      this.axisTag(ctx, geom, y1, this.priceLabel(drawing.p1.price), colour);
      if (selected) {
        ctx.fillStyle = handleColour;
        ctx.beginPath();
        ctx.arc(geom.layout.plotRight - 7, y1, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (drawing.type === 'trendline' || drawing.type === 'measure') {
      ctx.setLineDash(style.dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (selected) {
        ctx.fillStyle = handleColour;
        for (const [x, y] of [[x1, y1], [x2, y2]]) {
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (drawing.type === 'measure') {
        const diff = p2.price - drawing.p1.price;
        const pct = drawing.p1.price ? (diff / drawing.p1.price) * 100 : 0;
        const bars = Math.round(this.anchorIndex(p2) - this.anchorIndex(drawing.p1));
        const sign = diff >= 0 ? '+' : '';
        const lines = [
          `${sign}${this.priceLabel(diff)} (${sign}${pct.toFixed(2)}%)`,
          `${bars} bars`,
        ];
        const boxX = (x1 + x2) / 2;
        const boxY = Math.min(y1, y2) - 34;
        ctx.font = '11px ui-sans-serif, system-ui, -apple-system, sans-serif';
        const width = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 16;
        ctx.fillStyle = 'rgba(19, 23, 34, 0.92)';
        ctx.fillRect(boxX - width / 2, boxY - 8, width, 34);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX - width / 2, boxY - 8, width, 34);
        ctx.fillStyle = diff >= 0 ? '#26a69a' : '#ef5350';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lines[0], boxX, boxY + 2);
        ctx.fillStyle = this.ui.base;
        ctx.fillText(lines[1], boxX, boxY + 17);
      }
      return;
    }

    // Long / short position, laid out like the TradingView tool: a green profit
    // zone over a red loss zone, level markers on the price scale, and a
    // Qty / risk-reward label that turns green or red with the live PnL.
    if (drawing.type === 'longpos' || drawing.type === 'shortpos') {
      const metrics = this.positionMetrics(drawing);
      if (!metrics) return;
      const { levels, long, qty, rr, pnl, pnlAt, settings, outcome } = metrics;
      const entryY = toY(levels.entry);
      const stopY = toY(levels.stop);
      const targetY = toY(levels.target);
      const span = this.positionBounds(drawing, geom);
      const plotLeft = geom.layout.plotLeft;
      const plotRight = geom.layout.plotRight;
      // Keep a position visible even when its time span sits outside the
      // current window (a 1m trade on a 1d chart, or a chart scrolled away).
      // Instead of vanishing it, pin a readable box to the nearest chart edge.
      const rawWidth = Math.max(6, Math.min(span.right - span.left, 240));
      let left = Math.min(Math.max(span.left, plotLeft), plotRight - 6);
      let right = Math.min(Math.max(span.right, plotLeft + 6), plotRight);
      if (span.right < plotLeft) {
        left = plotLeft + 1;
        right = Math.min(plotRight, left + rawWidth);
      } else if (span.left > plotRight) {
        right = plotRight - 1;
        left = Math.max(plotLeft, right - rawWidth);
      } else if (right - left < 6) {
        right = Math.min(plotRight, left + 6);
        left = Math.max(plotLeft, right - 6);
      }
      const rewardTop = Math.min(entryY, targetY);
      const rewardBottom = Math.max(entryY, targetY);
      const riskTop = Math.min(entryY, stopY);
      const riskBottom = Math.max(entryY, stopY);
      // Position colours are per-object settings, falling back to the chart's
      // up/down palette, so long and short trades can be restyled like any
      // other indicator.
      const up = typeof settings.profitColor === 'string' ? settings.profitColor : this.options.upColor;
      const down = typeof settings.lossColor === 'string' ? settings.lossColor : this.options.downColor;
      const entryColour = typeof settings.entryColor === 'string' ? settings.entryColor : this.ui.strong;
      const showLabels = settings.showLabels !== false;
      // Where the trade actually ended: the coloured boxes stop on the bar that
      // took the target or the stop, and the rest of the projection is left as
      // a faint "what could have been" area, exactly like a closed position.
      const hitX = outcome ? clamp(geom.xOf(outcome.index), left, right) : right;
      const liveX = Math.max(left, hitX);
      // While the trade is open the zone it is moving into darkens with
      // progress, and the slice already travelled is darker still, so the fill
      // shows where price sits between entry and target/stop at a glance.
      const rawMark = Number.isFinite(this.lastPrice) ? this.lastPrice : levels.entry;
      const planTop = Math.min(levels.entry, levels.stop, levels.target);
      const planBottom = Math.max(levels.entry, levels.stop, levels.target);
      const mark = Math.min(Math.max(rawMark, planTop), planBottom);
      const markY = clamp(toY(mark), Math.min(rewardTop, riskTop), Math.max(rewardBottom, riskBottom));
      const rewardSpan = Math.abs(levels.target - levels.entry) || 1;
      const riskSpan = Math.abs(levels.stop - levels.entry) || 1;
      const move = (mark - levels.entry) * (long ? 1 : -1);
      const rewardProgress = clamp(move / rewardSpan, 0, 1);
      const riskProgress = clamp(-move / riskSpan, 0, 1);

      ctx.save();
      ctx.fillStyle = withAlpha(up, 0.16);
      ctx.fillRect(left, rewardTop, liveX - left, Math.max(1, rewardBottom - rewardTop));
      ctx.fillStyle = withAlpha(down, 0.16);
      ctx.fillRect(left, riskTop, liveX - left, Math.max(1, riskBottom - riskTop));
      if (outcome && liveX < right) {
        ctx.fillStyle = 'rgba(120, 123, 134, 0.07)';
        ctx.fillRect(liveX, rewardTop, right - liveX, Math.max(1, rewardBottom - rewardTop));
        ctx.fillRect(liveX, riskTop, right - liveX, Math.max(1, riskBottom - riskTop));
      }
      if (!outcome && Math.abs(markY - entryY) >= 1) {
        ctx.fillStyle = withAlpha(move >= 0 ? up : down, 0.16 + 0.22 * Math.max(rewardProgress, riskProgress));
        ctx.fillRect(left, Math.min(entryY, markY), right - left, Math.abs(markY - entryY));
      }
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = clamp(Number(settings.lineWidth) || 1, 0.5, 8);
      const flat = (y, colour) => {
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(left, Math.round(y) + 0.5);
        ctx.lineTo(right, Math.round(y) + 0.5);
        ctx.stroke();
      };
      // Solid target/stop/entry lines, as on TradingView's position tool.
      flat(targetY, up);
      flat(stopY, down);
      flat(entryY, entryColour);

      ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const percentOf = (value) => `${(((value - levels.entry) / levels.entry) * 100).toFixed(2)}%`;
      const money = (value) => numberFormat(2).format(Math.abs(value));
      const available = geom.layout.plotRight - geom.layout.plotLeft - 12;
      for (const [name, value, colour] of [
        ['Target', levels.target, up],
        ['Stop', levels.stop, down],
      ]) {
        const y = toY(value);
        const gain = pnlAt(value);
        const full = `${name} ${this.priceLabel(value)} (${percentOf(value)}) ${gain >= 0 ? '+' : '-'}${money(gain)}`;
        // Drop the money, then the percentage, before the label can run off a
        // narrow phone chart and get clipped at the left edge.
        let text = full;
        if (ctx.measureText(text).width > available) text = `${name} ${this.priceLabel(value)} (${percentOf(value)})`;
        if (ctx.measureText(text).width > available) text = `${name} ${this.priceLabel(value)}`;
        const width = Math.min(available + 4, ctx.measureText(text).width + 10);
        const tagX = Math.max(geom.layout.plotLeft + 2, right - width);
        ctx.fillStyle = 'rgba(19, 23, 34, 0.9)';
        ctx.fillRect(tagX, y - 8, width, 16);
        ctx.fillStyle = colour;
        ctx.fillText(text, tagX + 5, y);
      }

      const qtyDigits = clamp(Math.round(Number(settings.qtyPrecision) || 0), 0, 6);
      const qtyText = numberFormat(qtyDigits).format(qty);
      const caption = `${long ? 'Long' : 'Short'} · Qty ${qtyText} · 1:${rr.toFixed(2)}`;
      // A finished trade reports its realised result instead of a live PnL
      // that could drift after the target or stop was already filled.
      const settled = outcome ? pnlAt(outcome.price) : null;
      const live = outcome ? (outcome.hit === 'target' ? up : down) : pnl >= 0 ? up : down;
      const liveText = outcome
        ? `${outcome.hit === 'target' ? 'TP' : 'SL'} hit · ${settled >= 0 ? '+' : '-'}${money(settled)} (${percentOf(outcome.price)})`
        : `${pnl >= 0 ? '+' : '-'}${money(pnl)} (${percentOf(Number.isFinite(this.lastPrice) ? this.lastPrice : levels.entry)})`;
      ctx.textAlign = 'left';
      // The caption sits inside the box under the target line, so it never
      // lands on top of the target/stop labels, and it stays inside the plot
      // even when the entry bar is off screen on a phone.
      const boxTop = Math.min(rewardTop, riskTop);
      const boxBottom = Math.max(rewardBottom, riskBottom);
      // A position shows one small badge instead of a stack of value labels:
      // the signed percentage of the move away from entry, green while the
      // trade is in profit and red while it is in drawdown. Shorts invert the
      // move so a falling price still reads as positive profit.
      if (showLabels) {
        const progress = levels.entry ? ((mark - levels.entry) / levels.entry) * 100 * (long ? 1 : -1) : 0;
        const text = `${progress >= 0 ? '+' : ''}${progress.toFixed(2)}%`;
        ctx.font = '600 10px ui-sans-serif, system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const width = ctx.measureText(text).width + 11;
        const tagX = clamp(left + 6, geom.layout.plotLeft + 2, geom.layout.plotRight - width - 2);
        const tagY = boxTop + 13;
        ctx.fillStyle = 'rgba(19, 23, 34, 0.9)';
        ctx.fillRect(tagX, tagY - 7, width, 14);
        ctx.fillStyle = progress >= 0 ? up : down;
        ctx.fillText(text, tagX + 5, tagY);
        ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      }

      // The bar that filled the trade is marked with a vertical line and a
      // TP/SL badge at its level, so the result is visible at a glance.
      if (outcome) {
        const hitY = toY(outcome.price);
        const colour = outcome.hit === 'target' ? up : down;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(Math.round(hitX) + 0.5, boxTop);
        ctx.lineTo(Math.round(hitX) + 0.5, boxBottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hitX, hitY, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = colour;
        ctx.fill();
        const badge = outcome.hit === 'target' ? 'TP' : 'SL';
        ctx.font = '9px ui-sans-serif, system-ui, -apple-system, sans-serif';
        const badgeWidth = ctx.measureText(badge).width + 8;
        const badgeX = clamp(hitX + 6, geom.layout.plotLeft + 2, geom.layout.plotRight - badgeWidth - 2);
        ctx.fillStyle = 'rgba(19, 23, 34, 0.92)';
        ctx.fillRect(badgeX, hitY - 7, badgeWidth, 14);
        ctx.font = '9px ui-sans-serif, system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colour;
        ctx.fillText(badge, badgeX + 4, hitY);
        ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
        ctx.fillStyle = this.ui.strong;
      }

      // Handles once selected: a bar on the left edge slides the trade through
      // time, a dot on each level line resizes the risk/reward.
      if (selected) {
        const gripTop = boxTop + 24;
        const gripBottom = Math.max(gripTop + 14, boxBottom - 10);
        // Grips on both time edges: drag the left one to move the entry bar,
        // the right one to change how far the trade projects into the future.
        ctx.fillStyle = 'rgba(223, 228, 238, 0.3)';
        ctx.fillRect(left - 1.5, gripTop, 4, gripBottom - gripTop);
        ctx.fillRect(right - 2.5, gripTop, 4, gripBottom - gripTop);
        ctx.fillStyle = this.ui.strong;
        // Dots only when the box is wide enough that they cannot sit on top of
        // the level labels, which is the case on a narrow phone chart.
        for (const value of right - left < 130 ? [] : [levels.target, levels.entry, levels.stop]) {
          const y = toY(value);
          if (y < boxTop - 1 || y > boxBottom + 1) continue;
          ctx.beginPath();
          ctx.arc(left + 11, y, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }

    // Fixed Range Volume Profile: volume binned over the price range of the
    // dragged time selection, with the point of control and the 70% value area.
    if (drawing.type === 'frvp') {
      const profile = this.volumeProfile(drawing);
      if (!profile) return;
      const settings = this.frvpSettings(drawing);
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2);
      const width = Math.max(24, right - left);
      const profileWidth = Math.max(8, width * (clamp(Number(settings.width) || 100, 5, 100) / 100));
      const alignedLeft = settings.placement === 'left';
      const rect = geom.layout.candleRect;
      ctx.save();
      ctx.fillStyle = 'rgba(41, 98, 255, 0.07)';
      ctx.fillRect(left, rect.y, width, rect.h);
      // The value area is shaded behind the histogram, TradingView-style.
      if (settings.showValueArea) {
        const vaTop = toY(profile.vah);
        const vaBottom = toY(profile.val);
        ctx.fillStyle = withAlpha(settings.vaColor, 0.1);
        ctx.fillRect(left, Math.min(vaTop, vaBottom), width, Math.abs(vaBottom - vaTop));
      }
      const binHeight = Math.max(1, rect.h / profile.bins);
      for (let b = 0; b < profile.bins; b++) {
        const total = profile.totals[b];
        if (!total) continue;
        const y = toY(profile.min + (b + 1) * profile.step);
        const barWidth = (total / profile.peak) * profileWidth * 0.92;
        ctx.fillStyle =
          b === profile.poc && settings.showPoc
            ? withAlpha(settings.pocColor, 0.8)
            : withAlpha(settings.profileColor, 0.42);
        ctx.fillRect(alignedLeft ? left : right - barWidth, y, barWidth, Math.max(1, binHeight - 0.6));
      }
      ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const levels = [];
      if (settings.showValueArea) {
        levels.push(['VAH', profile.vah, settings.vaColor, true], ['VAL', profile.val, settings.vaColor, true]);
      }
      if (settings.showPoc) levels.push(['POC', profile.pocPrice, settings.pocColor, false]);
      for (const [label, value, tone, dashed] of levels) {
        const y = toY(value);
        ctx.strokeStyle = tone;
        ctx.setLineDash(dashed ? [3, 3] : []);
        ctx.lineWidth = label === 'POC' ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(left, Math.round(y) + 0.5);
        ctx.lineTo(right, Math.round(y) + 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!settings.showLabels) continue;
        const text = `${label} ${this.priceLabel(value)}`;
        const textWidth = Math.min(
          geom.layout.plotRight - geom.layout.plotLeft - 6,
          ctx.measureText(text).width + 8,
        );
        const tagX = Math.max(
          geom.layout.plotLeft + 2,
          Math.min(left, geom.layout.plotRight - textWidth),
        );
        ctx.fillStyle = 'rgba(19, 23, 34, 0.88)';
        ctx.fillRect(tagX, y - 8, textWidth, 16);
        ctx.fillStyle = tone;
        ctx.fillText(text, tagX + textWidth - 4, y);
      }
      if (settings.showValues) {
        ctx.fillStyle = this.ui.base;
        ctx.textAlign = alignedLeft ? 'left' : 'right';
        ctx.fillText(
          numberFormat(0).format(profile.total),
          alignedLeft ? left + 4 : right - 4,
          rect.y + 10,
        );
        ctx.textAlign = 'right';
      }
      // Selected profile: the two edges resize its time range, the body slides it.
      if (selected) {
        ctx.fillStyle = 'rgba(223, 228, 238, 0.3)';
        ctx.fillRect(left - 1.5, rect.y, 4, rect.h);
        ctx.fillRect(right - 2.5, rect.y, 4, rect.h);
      }
      ctx.restore();
      return;
    }

    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);

    if (drawing.type === 'rect') {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.setLineDash(style.dash);
      ctx.strokeRect(left, top, right - left, bottom - top);
      ctx.setLineDash([]);
      if (selected) this.drawCornerHandles(ctx, left, top, right, bottom, handleColour);
      return;
    }

    if (drawing.type === 'fib') {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.setLineDash(style.dash);
      ctx.strokeRect(left, top, right - left, bottom - top);
      ctx.setLineDash([]);
      ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const showLabels = ((drawing.settings || {}).showLabels !== false);
      // Fibonacci levels are continuous lines (never dotted) and can be edited
      // per object from the settings dialog.
      for (const ratio of this.fibLevels(drawing)) {
        const price = drawing.p1.price + (p2.price - drawing.p1.price) * ratio;
        const y = toY(price);
        ctx.strokeStyle = ratio === 0 || ratio === 1 ? colour : withAlpha(style.color, 0.7);
        ctx.lineWidth = ratio === 0 || ratio === 1 ? style.width : 1;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        if (!showLabels) continue;
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(`${ratio.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}  ${this.priceLabel(price)}`, right - 4, y - 7);
      }
      if (selected) this.drawCornerHandles(ctx, left, top, right, bottom, handleColour);
    }
  }

  /** Square grips on the four corners of a box-shaped drawing. */
  drawCornerHandles(ctx, left, top, right, bottom, colour) {
    ctx.save();
    ctx.fillStyle = colour;
    ctx.strokeStyle = this.options.background;
    ctx.lineWidth = 1;
    for (const [x, y] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
      ctx.beginPath();
      ctx.rect(x - 3.5, y - 3.5, 7, 7);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Volume-at-price histogram for a Fixed Range Volume Profile drawing. */
  volumeProfile(drawing) {
    if (!this.count) return null;
    const other = drawing.p2 || drawing.p1;
    const start = this.anchorIndex(drawing.p1);
    const finish = this.anchorIndex(other);
    const first = Math.round(Math.min(start, finish));
    const last = Math.round(Math.max(start, finish));
    const from = clamp(first, 0, this.count - 1);
    const to = clamp(last, 0, this.count - 1);
    if (to - from < 1) return null;
    const settings = drawing.settings || {};
    const bins = clamp(Math.round(Number(settings.rows) || 24), 4, 200);
    const valueArea = clamp(Number(settings.valueArea) || 70, 10, 95) / 100;
    const key = `${from}|${to}|${this.count}|${bins}|${valueArea}`;
    const cached = this.profileCache.get(drawing);
    if (cached && cached.key === key) return cached.profile;

    let min = Infinity;
    let max = -Infinity;
    for (let i = from; i <= to; i++) {
      if (this.low[i] < min) min = this.low[i];
      if (this.high[i] > max) max = this.high[i];
    }
    if (!(max > min)) return null;
    const step = (max - min) / bins;
    const totals = new Array(bins).fill(0);
    for (let i = from; i <= to; i++) {
      const volume = this.volume[i] || 0;
      if (!(volume > 0)) continue;
      // A bar's volume is spread evenly over the prices it traded through.
      const lowBin = clamp(Math.floor((this.low[i] - min) / step), 0, bins - 1);
      const highBin = clamp(Math.floor((this.high[i] - min) / step), 0, bins - 1);
      const share = volume / (highBin - lowBin + 1);
      for (let b = lowBin; b <= highBin; b++) totals[b] += share;
    }
    const peak = Math.max(...totals);
    if (!(peak > 0)) return null;
    const poc = totals.indexOf(peak);
    const total = totals.reduce((sum, value) => sum + value, 0);
    let low = poc;
    let high = poc;
    let covered = totals[poc];
    while (covered < total * valueArea && (low > 0 || high < bins - 1)) {
      const below = low > 0 ? totals[low - 1] : -1;
      const above = high < bins - 1 ? totals[high + 1] : -1;
      if (above >= below) {
        high += 1;
        covered += Math.max(above, 0);
      } else {
        low -= 1;
        covered += Math.max(below, 0);
      }
    }
    const profile = {
      min,
      max,
      step,
      bins,
      totals,
      peak,
      total,
      poc,
      pocPrice: min + (poc + 0.5) * step,
      vah: min + (high + 1) * step,
      val: min + low * step,
    };
    this.profileCache.set(drawing, { key, profile });
    return profile;
  }

  axisTag(ctx, geom, y, text, colour) {
    ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
    const width = Math.min(geom.layout.padRight - 2, Math.max(42, ctx.measureText(text).width + 12));
    ctx.fillStyle = colour;
    ctx.fillRect(geom.layout.plotRight + 1, y - 9, width, 18);
    ctx.fillStyle = '#131722';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, geom.layout.plotRight + 1 + width / 2, y);
  }

  pointFromPixel(x, y) {
    const geom = this.geom;
    if (!geom) return null;
    const index = geom.offset + ((x - geom.layout.plotLeft) / geom.layout.usableWidth) * geom.count - 0.5;
    const clamped = clamp(index, -20, this.count + 20);
    return {
      index: clamped,
      // The timestamp is the durable anchor: `index` is only a cache of it for
      // the data set that is currently loaded.
      time: this.timeAt(clamped),
      price: geom.toPrice(y),
    };
  }

  /* ---------------------------------------------- time-anchored drawings */

  /** Median spacing between bars, used to place anchors outside the data. */
  barStepMs() {
    if (this.barStepCache) return this.barStepCache;
    const diffs = [];
    const from = Math.max(1, this.count - 60);
    for (let i = from; i < this.count; i++) {
      const diff = this.times[i] - this.times[i - 1];
      if (diff > 0) diffs.push(diff);
    }
    diffs.sort((a, b) => a - b);
    this.barStepCache = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 60000;
    return this.barStepCache;
  }

  /**
   * Fractional bar index for a timestamp. A time inside the loaded range lands
   * between the two surrounding bars; a time before the first bar (or after the
   * last) extrapolates so the object stays off-screen instead of piling up on
   * the edge of a shorter timeframe.
   */
  indexForTime(time) {
    if (!this.count || !Number.isFinite(time)) return null;
    const step = this.barStepMs();
    const first = this.times[0];
    const last = this.times[this.count - 1];
    if (time < first) return (time - first) / step;
    if (time > last) return this.count - 1 + (time - last) / step;
    let lo = 0;
    let hi = this.count - 1;
    let index = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.times[mid] <= time) {
        index = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const next = Math.min(this.count - 1, index + 1);
    const span = this.times[next] - this.times[index];
    return index + (span > 0 ? clamp((time - this.times[index]) / span, 0, 1) : 0);
  }

  /**
   * Bar index a drawing anchor should be painted at. The timestamp is the
   * source of truth: the stored index is only a cache for the data set that
   * was loaded when it was last written, so painting looks the time up on
   * every frame instead of trusting a number that the candles can invalidate.
   */
  anchorIndex(point) {
    if (!point) return 0;
    if (Number.isFinite(point.time)) {
      const index = this.indexForTime(point.time);
      if (index !== null) return index;
    }
    return Number.isFinite(point.index) ? point.index : 0;
  }

  /** Timestamp of a bar index, extrapolated when the index is off the data. */
  timeAt(index) {
    if (!this.count || !Number.isFinite(index)) return null;
    const step = this.barStepMs();
    if (index <= 0) return this.times[0] + index * step;
    if (index >= this.count - 1) {
      return this.times[this.count - 1] + (index - (this.count - 1)) * step;
    }
    const base = Math.floor(index);
    const frac = index - base;
    return this.times[base] + (this.times[base + 1] - this.times[base]) * frac;
  }

  /**
   * Re-attach every drawing to the bars it was created on. Positions and
   * drawings are stored with a timestamp per anchor, so loading a new range,
   * switching timeframe or streaming fresh candles can never push a position
   * onto a different candle.
   */
  syncDrawingAnchors() {
    if (!this.count) return;
    for (const drawing of this.drawings) {
      if (!drawing || !drawing.p1) continue;
      for (const point of [drawing.p1, drawing.p2]) {
        if (!point || typeof point !== 'object') continue;
        if (Number.isFinite(point.time)) {
          const index = this.indexForTime(point.time);
          if (index !== null) point.index = index;
        } else if (Number.isFinite(point.index) && point.index >= 0 && point.index < this.count) {
          // Older workspaces stored only a bar index. Adopt the candle it sits
          // on the first time it is opened, so it survives the next switch.
          point.time = this.times[Math.round(point.index)];
        }
      }
      if (!POSITION_TYPES.has(drawing.type)) continue;
      const levels = this.positionLevels(drawing);
      if (!levels) continue;
      if (!drawing.p2) {
        drawing.p2 = {
          index: drawing.p1.index + POSITION_BARS,
          time: this.timeAt(drawing.p1.index + POSITION_BARS),
          price: levels.stop,
        };
      } else if (!Number.isFinite(drawing.p2.time)) {
        drawing.p2.time = this.timeAt(
          Number.isFinite(drawing.p2.index) ? drawing.p2.index : drawing.p1.index + POSITION_BARS,
        );
      }
      // A trade shorter than one bar of the current timeframe still needs a
      // visible right edge to grab.
      if (!(drawing.p2.index > drawing.p1.index)) drawing.p2.index = drawing.p1.index + 1;
    }
  }

  hitTestDrawing(x, y) {
    const geom = this.geom;
    if (!geom || !this.drawings.length) return null;
    for (let i = this.drawings.length - 1; i >= 0; i--) {
      const drawing = this.drawings[i];
      const x1 = geom.xOf(this.anchorIndex(drawing.p1));
      const y1 = geom.toY(drawing.p1.price);
      const point = drawing.p2 || drawing.p1;
      const x2 = geom.xOf(this.anchorIndex(point));
      const y2 = geom.toY(point.price);
      if (drawing.type === 'hline') {
        if (Math.abs(y - y1) <= 5) return drawing;
      } else if (drawing.type === 'trendline' || drawing.type === 'measure') {
        if (distanceToSegment(x, y, x1, y1, x2, y2) <= 6) return drawing;
      } else if (drawing.type === 'frvp') {
        // The profile spans the full candle area between its two bars, so the
        // histogram is grabbable anywhere down the plot, not just on its two
        // anchor prices.
        const first = Math.min(x1, x2) - 4;
        const last = Math.max(x1, x2) + 4;
        const rect = geom.layout.candleRect;
        if (x >= first && x <= last && y >= rect.y && y <= rect.y + rect.h) return drawing;
      } else if (drawing.type === 'longpos' || drawing.type === 'shortpos') {
        // The whole profit/loss box is grabbable, from the entry bar to the
        // right edge, so the trade can be dragged from anywhere inside it and
        // a tap opens its settings.
        const levels = this.positionLevels(drawing);
        const top = levels ? Math.min(geom.toY(levels.target), geom.toY(levels.stop)) : Math.min(y1, y2);
        const bottom = levels ? Math.max(geom.toY(levels.target), geom.toY(levels.stop)) : Math.max(y1, y2);
        const span = this.positionBounds(drawing, geom);
        const plotLeft = geom.layout.plotLeft;
        const plotRight = geom.layout.plotRight;
        const rawWidth = Math.max(6, Math.min(span.right - span.left, 240));
        let left = Math.min(Math.max(span.left, plotLeft), plotRight - 6);
        let right = Math.min(Math.max(span.right, plotLeft + 6), plotRight);
        if (span.right < plotLeft) {
          left = plotLeft + 1;
          right = Math.min(plotRight, left + rawWidth);
        } else if (span.left > plotRight) {
          right = plotRight - 1;
          left = Math.max(plotLeft, right - rawWidth);
        }
        if (x >= left - 9 && x <= right + 9 && y >= top - 4 && y <= bottom + 4) return drawing;
      } else {
        const left = Math.min(x1, x2) - 4;
        const right = Math.max(x1, x2) + 4;
        const top = Math.min(y1, y2) - 4;
        const bottom = Math.max(y1, y2) + 4;
        if (x >= left && x <= right && y >= top && y <= bottom) return drawing;
      }
    }
    return null;
  }

  finalizeDrawing() {
    const drawing = this.pendingDrawing;
    this.pendingDrawing = null;
    if (!drawing) return;
    const point = drawing.p2 || drawing.p1;
    const geom = this.geom;
    const visible =
      geom && Math.abs(geom.xOf(point.index) - geom.xOf(drawing.p1.index)) > 3
        ? true
        : Math.abs((point.price - drawing.p1.price) / (drawing.p1.price || 1)) > 1e-6;
    const position = drawing.type === 'longpos' || drawing.type === 'shortpos';
    if (!visible && !position) {
      this.invalidateOverlay();
      return;
    }
    if (position) {
      // One click places the trade with a default stop and a 2R target; a drag
      // sets the stop directly. Both then stay editable from the settings
      // dialog, exactly like the TradingView position tool.
      const long = drawing.type === 'longpos';
      const entry = drawing.p1.price;
      const dragged = long ? entry - point.price : point.price - entry;
      const span = geom ? geom.extent.max - geom.extent.min : 0;
      const risk = dragged > span * 0.015 ? dragged : Math.max(span * 0.08, Math.abs(entry) * 1e-5);
      const stop = long ? entry - risk : entry + risk;
      drawing.levels = { entry, stop, target: long ? entry + risk * 2 : entry - risk * 2 };
      // Keep the default projection inside the visible plot when the trade is
      // placed on the newest candle, so its right edge is there to grab instead
      // of sitting off-screen behind the price axis.
      const start = this.anchorIndex(drawing.p1);
      const viewEnd = geom ? geom.offset + geom.count - 1 : start + POSITION_BARS;
      const end = clamp(Math.min(start + POSITION_BARS, viewEnd - 1), start + 2, start + POSITION_BARS);
      drawing.p2 = { index: end, time: this.timeAt(end), price: stop };
      drawing.settings = { ...POSITION_DEFAULTS, ...(drawing.settings || {}) };
      drawing.bars = Math.max(2, end - start);
    }
    this.drawings.push(drawing);
    this.selectedId = drawing.id;
    this.emitDrawings();
    this.setTool('cursor');
    this.invalidate();
  }

  newDrawing(type, point) {
    return {
      id: `drawing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      p1: point,
      p2: { ...point },
    };
  }

  /* ---------------------------------------------------- position tools */

  positionLevels(drawing) {
    if (drawing.levels && Number.isFinite(drawing.levels.entry) && Number.isFinite(drawing.levels.stop)) {
      return drawing.levels;
    }
    const entry = drawing.p1?.price;
    const stop = drawing.p2?.price;
    if (!Number.isFinite(entry) || !Number.isFinite(stop) || entry === stop) return null;
    const long = drawing.type === 'longpos';
    const risk = Math.abs(entry - stop);
    return { entry, stop, target: long ? entry + risk * 2 : entry - risk * 2 };
  }

  /** Pixel span of a position box: the entry bar to its draggable right edge. */
  positionBounds(drawing, geom) {
    const startIndex = this.anchorIndex(drawing.p1);
    const rawEnd = drawing.p2 ? this.anchorIndex(drawing.p2) : startIndex + POSITION_BARS;
    const endIndex = rawEnd > startIndex ? rawEnd : startIndex + 1;
    const left = geom.xOf(startIndex);
    const right = geom.xOf(endIndex);
    return {
      startIndex,
      endIndex,
      left,
      // A trade shorter than one bar of the current timeframe still has to be
      // visible and draggable instead of collapsing to a zero-width line.
      right: Math.max(right, left + 8),
    };
  }

  positionSettings(drawing) {
    return { ...POSITION_DEFAULTS, ...(drawing?.settings || {}) };
  }

  /**
   * First bar inside the trade's span where price reached the target or the
   * stop, the way the TradingView position tool reports a result. If one bar
   * touches both levels the stop is assumed to have filled first, because the
   * intra-bar order is unknowable and the conservative reading is safer.
   */
  positionOutcome(drawing, levels = this.positionLevels(drawing)) {
    if (!levels || !this.count) return null;
    const startIndex = this.anchorIndex(drawing.p1);
    const endIndex = drawing.p2 ? this.anchorIndex(drawing.p2) : startIndex + POSITION_BARS;
    const startBar = Math.floor(startIndex);
    const endBar = Math.floor(endIndex);
    // The entry bar itself traded before the order existed, so detection starts
    // on the next bar. The entry bar is only judged when the trade's whole life
    // fits inside it (a short trade on 1D/1W), where there is no next bar.
    let from;
    let to;
    if (endBar === startBar && startBar >= 0 && startBar < this.count) {
      from = startBar;
      to = startBar;
    } else {
      from = Math.max(0, startBar + 1);
      to = Math.min(this.count - 1, endBar);
      if (to < from) return null;
    }
    const long = drawing.type === 'longpos';
    const key = `${from}|${to}|${this.count}|${levels.entry}|${levels.stop}|${levels.target}|${this.high[to]}|${this.low[to]}`;
    const cached = this.outcomeCache.get(drawing);
    if (cached && cached.key === key) return cached.outcome;
    let outcome = null;
    for (let i = from; i <= to; i++) {
      if (long) {
        if (this.low[i] <= levels.stop) {
          outcome = { hit: 'stop', index: i, price: levels.stop };
          break;
        }
        if (this.high[i] >= levels.target) {
          outcome = { hit: 'target', index: i, price: levels.target };
          break;
        }
      } else {
        if (this.high[i] >= levels.stop) {
          outcome = { hit: 'stop', index: i, price: levels.stop };
          break;
        }
        if (this.low[i] <= levels.target) {
          outcome = { hit: 'target', index: i, price: levels.target };
          break;
        }
      }
    }
    this.outcomeCache.set(drawing, { key, outcome });
    return outcome;
  }

  positionMetrics(drawing) {
    const levels = this.positionLevels(drawing);
    if (!levels) return null;
    const settings = this.positionSettings(drawing);
    const long = drawing.type === 'longpos';
    const risk = Math.abs(levels.entry - levels.stop);
    const riskMoney = Math.max(0, Number(settings.accountSize) || 0) * (Math.max(0, Number(settings.riskPercent) || 0) / 100);
    const lot = Math.max(1e-12, Number(settings.lotSize) || 1);
    const qty = risk > 0 ? Math.floor(riskMoney / risk / lot) * lot : 0;
    const pnlAt = (price) => (long ? price - levels.entry : levels.entry - price) * qty;
    const rr = risk > 0 ? Math.abs(levels.target - levels.entry) / risk : 0;
    const mark = Number.isFinite(this.lastPrice) ? this.lastPrice : levels.entry;
    const outcome = this.positionOutcome(drawing, levels);
    return { levels, settings, long, qty, rr, pnlAt, pnl: pnlAt(mark), riskMoney, outcome };
  }

  /** Defaults for the Fixed Range Volume Profile settings dialog. */
  frvpSettings(drawing) {
    const stored = drawing?.settings || {};
    const settings = {
      rows: 24,
      valueArea: 70,
      placement: 'right',
      width: 100,
      showPoc: true,
      showValueArea: true,
      showLabels: true,
      showValues: false,
      profileColor: '#4c9aff',
      pocColor: '#f0b90b',
      vaColor: '#8b93a7',
      ...stored,
    };
    // Workspaces saved before the label toggle was split honour the old
    // "Show VAH / VAL / POC" flag instead of turning every label back on.
    if (stored.showLabels === undefined && stored.showLevels !== undefined) {
      settings.showLabels = stored.showLevels !== false;
    }
    return settings;
  }

  /** Fibonacci ratios for a drawing: saved custom levels or the default set. */
  fibLevels(drawing) {
    const custom = drawing?.settings?.levels;
    if (Array.isArray(custom)) {
      const values = custom
        .map(Number)
        .filter((value) => Number.isFinite(value) && value >= 0 && value <= 1);
      if (values.length) return [...new Set(values)].sort((a, b) => a - b);
    }
    return FIB_LEVELS;
  }

  getDrawing(id) {
    return this.drawings.find((item) => item.id === id) || null;
  }

  /** Patch a drawing's levels and/or settings from the settings dialog. */
  updateDrawing(id, patch = {}) {
    const drawing = this.getDrawing(id);
    if (!drawing) return;
    const long = drawing.type === 'longpos';
    if (patch.settings) drawing.settings = { ...(drawing.settings || {}), ...patch.settings };
    // Any object can move or resize through its anchor points, so lines,
    // boxes and Fibonacci drawings are editable numerically as well as by drag.
    if (patch.points && typeof patch.points === 'object') {
      for (const key of ['p1', 'p2']) {
        const source = patch.points[key];
        if (!source || !drawing[key]) continue;
        const price = Number(source.price);
        const index = Number(source.index);
        drawing[key] = {
          ...drawing[key],
          ...(Number.isFinite(price) ? { price } : {}),
          ...(Number.isFinite(index) ? { index } : {}),
        };
      }
    }
    if (patch.levels) {
      const current = this.positionLevels(drawing) || { entry: 0, stop: 0, target: 0 };
      const next = { ...current };
      for (const key of ['entry', 'stop', 'target']) {
        const value = Number(patch.levels[key]);
        if (Number.isFinite(value)) next[key] = value;
      }
      // Keep the tool honest: a long needs its stop below and its target above
      // the entry, a short the other way round.
      if (long) {
        if (next.stop >= next.entry) next.stop = next.entry - Math.abs(next.entry - next.stop || next.entry * 1e-4);
        if (next.target <= next.entry) next.target = next.entry + Math.abs(next.target - next.entry || next.entry * 2e-4);
      } else {
        if (next.stop <= next.entry) next.stop = next.entry + Math.abs(next.stop - next.entry || next.entry * 1e-4);
        if (next.target >= next.entry) next.target = next.entry - Math.abs(next.entry - next.target || next.entry * 2e-4);
      }
      drawing.levels = next;
      drawing.p1 = { ...drawing.p1, price: next.entry };
      drawing.p2 = {
        ...(drawing.p2 || drawing.p1),
        price: next.stop,
      };
      if (!Number.isFinite(drawing.p2.time)) {
        drawing.p2.time = this.timeAt(this.anchorIndex(drawing.p1) + POSITION_BARS);
      }
    }
    this.emitDrawings();
    this.invalidate();
  }

  beginDrawingDrag(drawing, point) {
    const geom = this.geom;
    if (!geom) return null;
    // A locked object can still be selected to show its settings, but no drag
    // may move or resize it.
    if (drawing.locked) {
      return {
        drawingId: drawing.id,
        handle: 'locked',
        originX: point.x,
        originY: point.y,
        start: this.pointFromPixel(point.x, point.y),
        origin: { p1: { ...drawing.p1 }, p2: drawing.p2 ? { ...drawing.p2 } : null },
        moved: false,
      };
    }
    // The volume profile is a time-range object: its edges resize the range and
    // its body slides the whole profile, with the price span re-derived.
    if (drawing.type === 'frvp') {
      const other = drawing.p2 || drawing.p1;
      const start = this.anchorIndex(drawing.p1);
      const finish = this.anchorIndex(other);
      const left = geom.xOf(Math.min(start, finish));
      const right = geom.xOf(Math.max(start, finish));
      if (point.x < left - 9 || point.x > right + 9) return null;
      return {
        drawingId: drawing.id,
        handle: point.x <= left + 7 ? 'left' : point.x >= right - 7 ? 'right' : 'body',
        originX: point.x,
        originY: point.y,
        originIndex: Math.min(start, finish),
        originEnd: Math.max(start, finish),
        origin: null,
        moved: false,
      };
    }
    // Every other object is draggable too. Lines and boxes store their anchors
    // in bar and price space, so a drag can slide them or stretch them from an
    // endpoint, which is what lets a trend line be lengthened on the chart.
    if (drawing.type !== 'longpos' && drawing.type !== 'shortpos') {
      const start = this.pointFromPixel(point.x, point.y);
      if (!start) return null;
      const drag = {
        drawingId: drawing.id,
        handle: 'body',
        originX: point.x,
        originY: point.y,
        start,
        origin: {
          p1: { ...drawing.p1 },
          p2: drawing.p2 ? { ...drawing.p2 } : null,
        },
        moved: false,
      };
      if (drawing.type === 'hline') {
        drag.handle = 'price';
        return drag;
      }
      const other = drawing.p2 || drawing.p1;
      const x1 = geom.xOf(drawing.p1.index);
      const y1 = geom.toY(drawing.p1.price);
      const x2 = geom.xOf(other.index);
      const y2 = geom.toY(other.price);
      const near = (x, y) => Math.hypot(point.x - x, point.y - y) <= 13;
      if (drawing.type === 'trendline' || drawing.type === 'measure') {
        // Endpoint grips stretch the line; dragging the body moves both ends.
        if (near(x1, y1)) drag.handle = 'p1';
        else if (near(x2, y2)) drag.handle = 'p2';
        return drag;
      }
      if (drawing.type === 'rect' || drawing.type === 'fib') {
        if (near(x1, y1)) drag.handle = 'p1';
        else if (near(x2, y2)) drag.handle = 'p2';
        else if (near(x2, y1)) drag.handle = 'ne';
        else if (near(x1, y2)) drag.handle = 'sw';
      }
      return drag;
    }
    const levels = this.positionLevels(drawing);
    if (!levels) return null;
    const span = this.positionBounds(drawing, geom);
    if (point.x < span.left - 9 || point.x > span.right + 9) return null;
    // The two edge handles resize the box in time, the level lines resize its
    // prices, and the body moves the whole trade in time and in price.
    const near = (value) => Math.abs(geom.toY(value) - point.y) <= 7;
    const handle =
      point.x <= span.left + 7
        ? 'left'
        : point.x >= span.right - 7
          ? 'right'
          : near(levels.target)
            ? 'target'
            : near(levels.stop)
              ? 'stop'
              : near(levels.entry)
                ? 'entry'
                : 'body';
    return {
      drawingId: drawing.id,
      handle,
      originX: point.x,
      originY: point.y,
      originIndex: this.anchorIndex(drawing.p1),
      originEnd: span.endIndex,
      origin: { ...levels },
      moved: false,
    };
  }

  dragDrawing(point, geom) {
    const drag = this.dragging;
    const drawing = this.getDrawing(drag.drawingId);
    if (!drawing) {
      this.dragging = null;
      return;
    }
    if (drawing.locked) return;
    if (drawing.type === 'frvp') {
      const dx = point.x - drag.originX;
      if (Math.abs(dx) > 2) drag.moved = true;
      const bars = dx / Math.max(0.0001, geom.barWidth);
      const minBars = 2;
      let start = drag.originIndex;
      let end = drag.originEnd;
      if (drag.handle === 'body') {
        start += bars;
        end += bars;
      } else if (drag.handle === 'left') {
        start = Math.min(start + bars, end - minBars);
      } else if (drag.handle === 'right') {
        end = Math.max(end + bars, start + minBars);
      }
      start = clamp(start, 0, this.count - 1);
      end = clamp(end, start + minBars, this.count - 1);
      drawing.p1 = { ...drawing.p1, index: start, time: this.timeAt(start) };
      drawing.p2 = { ...(drawing.p2 || drawing.p1), index: end, time: this.timeAt(end) };
      this.invalidate();
      return;
    }
    // Trend lines, horizontal lines, rectangles and Fibonacci objects move and
    // resize through the anchors captured when the drag started.
    if (drawing.type !== 'longpos' && drawing.type !== 'shortpos') {
      const origin = drag.origin;
      if (!origin) {
        this.dragging = null;
        return;
      }
      const current = this.pointFromPixel(point.x, point.y);
      if (!current) return;
      const dx = point.x - drag.originX;
      const dy = point.y - drag.originY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
      const shiftIndex = current.index - drag.start.index;
      const shiftPrice = current.price - drag.start.price;
      const p1 = { ...origin.p1 };
      const p2 = origin.p2 ? { ...origin.p2 } : null;
      if (drag.handle === 'body' || drag.handle === 'price') {
        if (drag.handle === 'body') {
          p1.index += shiftIndex;
          if (p2) p2.index += shiftIndex;
        }
        p1.price += shiftPrice;
        if (p2) p2.price += shiftPrice;
      } else if (drag.handle === 'p1') {
        p1.index += shiftIndex;
        p1.price += shiftPrice;
      } else if (drag.handle === 'p2' && p2) {
        p2.index += shiftIndex;
        p2.price += shiftPrice;
      } else if (drag.handle === 'ne' && p2) {
        p2.index += shiftIndex;
        p1.price += shiftPrice;
      } else if (drag.handle === 'sw' && p2) {
        p1.index += shiftIndex;
        p2.price += shiftPrice;
      }
      const maxIndex = this.count + 60;
      drawing.p1 = { ...drawing.p1, index: clamp(p1.index, -20, maxIndex), price: p1.price };
      if (drawing.p2 && p2) {
        drawing.p2 = { ...drawing.p2, index: clamp(p2.index, -20, maxIndex), price: p2.price };
      }
      this.invalidate();
      return;
    }
    const levels = this.positionLevels(drawing);
    if (!levels) {
      this.dragging = null;
      return;
    }
    const dx = point.x - drag.originX;
    const dy = point.y - drag.originY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true;
    const next = { ...drag.origin };
    const resizesTime = drag.handle === 'left' || drag.handle === 'right';
    if (!resizesTime) {
      const shift = geom.toPrice(point.y) - geom.toPrice(drag.originY);
      if (drag.handle === 'body') {
        next.entry += shift;
        next.target += shift;
        next.stop += shift;
      } else {
        next[drag.handle] += shift;
      }
    }
    if (drawing.type === 'longpos') {
      next.stop = Math.min(next.stop, next.entry - Math.abs(next.entry) * 1e-6);
      next.target = Math.max(next.target, next.entry + Math.abs(next.entry) * 1e-6);
    } else {
      next.stop = Math.max(next.stop, next.entry + Math.abs(next.entry) * 1e-6);
      next.target = Math.min(next.target, next.entry - Math.abs(next.entry) * 1e-6);
    }
    // The body slides the whole trade through time, the left grip moves the
    // entry bar, and the right grip stretches or shrinks the projection.
    const minBars = 1;
    const bars = dx / Math.max(0.0001, geom.barWidth);
    let startIndex = drag.originIndex ?? this.anchorIndex(drawing.p1);
    let endIndex = drag.originEnd ?? startIndex + POSITION_BARS;
    if (drag.handle === 'body') {
      startIndex += bars;
      endIndex += bars;
    } else if (drag.handle === 'left') {
      startIndex = Math.min(startIndex + bars, endIndex - minBars);
    } else if (drag.handle === 'right') {
      endIndex = Math.max(endIndex + bars, startIndex + minBars);
    }
    const index = clamp(startIndex, -20, this.count + 60);
    const end = clamp(endIndex, index + minBars, this.count + 120);
    drawing.levels = next;
    drawing.p1 = { ...drawing.p1, index, time: this.timeAt(index), price: next.entry };
    drawing.p2 = { ...(drawing.p2 || drawing.p1), index: end, time: this.timeAt(end), price: next.stop };
    this.invalidate();
  }

  /* --------------------------------------------------------------- overlay */

  drawOverlay() {
    const ctx = this.octx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.geom || !this.count) return;
    this.drawLegend(ctx, this.geom);
    this.drawCrosshair(ctx, this.geom);
    if (this.pendingDrawing) {
      this.drawDrawingPreview(ctx, this.geom);
    }
  }

  hoverIndex(geom) {
    if (!this.mouse.inside || this.mouse.x == null) return geom.end - 1;
    const ratio = clamp((this.mouse.x - geom.layout.plotLeft) / geom.layout.usableWidth, 0, 1);
    return clamp(Math.floor(geom.offset + ratio * geom.count), geom.start, geom.end - 1);
  }

  drawLegend(ctx, geom) {
    this.legendHits = [];
    const index = this.mouse.inside && this.mouse.y < geom.layout.candleRect.y + geom.layout.candleRect.h
      ? this.hoverIndex(geom)
      : geom.end - 1;
    if (index < 0) return;
    const previous = index > 0 ? this.close[index - 1] : this.close[index];
    const change = this.close[index] - previous;
    const percent = previous ? (change / previous) * 100 : 0;
    const colour = change >= 0 ? this.options.upColor : this.options.downColor;

    ctx.font = '11px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const rowStart = geom.layout.plotLeft + 8;
    const limit = geom.layout.plotRight - 6;
    let x = rowStart;
    let y = geom.layout.candleRect.y + 14;
    // Fields wrap onto a second line instead of running over the price axis,
    // which is what a 390px-wide phone chart needs.
    const put = (text, fill = this.ui.base, gap = 8) => {
      const width = ctx.measureText(text).width;
      if (x > rowStart && x + width > limit) {
        x = rowStart;
        y += 14;
      }
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      x += width + gap;
    };

    // A phone legend has no room for the exchange and date strip; dropping them
    // keeps the row to two or three lines instead of five.
    const narrow = geom.layout.usableWidth < 520;
    put(`${this.meta.symbol || ''} · ${this.meta.intervalLabel || this.meta.interval || ''}`, this.ui.strong, 6);
    if (!narrow && this.meta.exchange) {
      put(`· ${this.meta.exchange}`, this.ui.muted, 10);
    }
    const dateLabel =
      this.meta.interval === '1d' || this.meta.interval === '1wk' || this.meta.interval === '1mo'
        ? this.formatCached('dayYear', this.times[index])
        : this.formatCached('full', this.times[index]);
    if (!narrow) put(dateLabel, this.ui.base, 12);
    put(`O ${this.priceLabel(this.open[index])}`, this.ui.strong);
    put(`H ${this.priceLabel(this.high[index])}`, this.ui.strong);
    put(`L ${this.priceLabel(this.low[index])}`, this.ui.strong);
    put(`C ${this.priceLabel(this.close[index])}`, colour);
    const sign = change >= 0 ? '+' : '';
    put(`${sign}${this.priceLabel(change)} (${sign}${percent.toFixed(2)}%)`, colour, 12);

    let legendY = y + 16;
    const hits = [];
    const hovered = this.legendHitAt(this.mouse.x, this.mouse.y);
    for (const indicator of this.indicators) {
      if (indicator.pane === 'separate') continue;
      const rowStart = geom.layout.plotLeft + 8;
      let lx = rowStart;
      // The study name always leads the row, so box-only studies still show
      // something to click for settings instead of an invisible hotspot.
      if (indicator.name) {
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(indicator.name, lx, legendY);
        lx += ctx.measureText(indicator.name).width + 10;
      }
      for (const plot of indicator.plots) {
        if (plot.type === 'histogram') continue;
        const value = plot.values[index];
        const text = value == null ? '—' : this.priceLabel(value);
        ctx.fillStyle = plot.color;
        ctx.fillText(plot.title, lx, legendY);
        lx += ctx.measureText(plot.title).width + 5;
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(text, lx, legendY);
        lx += ctx.measureText(text).width + 12;
      }
      if (indicator.id) {
        hits.push({ id: indicator.id, x: rowStart - 4, y: legendY - 8, w: Math.max(48, lx - rowStart), h: 15 });
        // TradingView underlines the legend entry you can open settings from.
        if (hovered && hovered.id === indicator.id) {
          ctx.strokeStyle = '#2962ff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rowStart, Math.round(legendY) + 5.5);
          ctx.lineTo(Math.max(rowStart + 12, lx - 6), Math.round(legendY) + 5.5);
          ctx.stroke();
        }
      }
      legendY += 15;
    }

    for (let p = 0; p < geom.layout.separate.length; p++) {
      const indicator = geom.layout.separate[p];
      const rect = geom.layout.separateRect[p];
      const digits = clamp(Number.isFinite(indicator.precision) ? indicator.precision : 2, 0, 8);
      let lx = rect.x + 8;
      const ly = rect.y + 11;
      const rowStart = lx;
      if (indicator.name) {
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(indicator.name, lx, ly);
        lx += ctx.measureText(indicator.name).width + 10;
      }
      for (const plot of indicator.plots) {
        const value = plot.values[index];
        const text = value == null ? '—' : this.priceLabel(value, digits);
        ctx.fillStyle = plot.color;
        ctx.fillText(plot.title, lx, ly);
        lx += ctx.measureText(plot.title).width + 5;
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(text, lx, ly);
        lx += ctx.measureText(text).width + 12;
      }
      if (indicator.id) {
        hits.push({ id: indicator.id, x: rowStart - 4, y: ly - 8, w: Math.max(48, lx - rowStart), h: 15 });
      }
    }
    this.legendHits = hits;
  }

  legendHitAt(x, y) {
    if (x == null || y == null || !this.legendHits.length) return null;
    for (const hit of this.legendHits) {
      if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
    }
    return null;
  }

  drawCrosshair(ctx, geom) {
    if (!this.mouse.inside || this.mouse.x == null || this.mouse.y == null) return;
    const { x, y } = this.mouse;
    const { layout } = geom;
    if (x < layout.plotLeft || x > layout.plotRight) return;
    if (y < layout.padTop || y > this.lastPaneBottom(layout)) return;

    const index = this.hoverIndex(geom);
    const snapX = Math.round(geom.xOf(index)) + 0.5;

    ctx.save();
    ctx.strokeStyle = COLORS.crosshair;
    ctx.globalAlpha = 0.7;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(snapX, layout.padTop);
    ctx.lineTo(snapX, this.lastPaneBottom(layout));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(layout.plotLeft, Math.round(y) + 0.5);
    ctx.lineTo(layout.plotRight, Math.round(y) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    const timeText =
      this.isIntraday() || this.meta.interval === '1d'
        ? this.formatCached('full', this.times[index])
        : this.formatCached('dayYear', this.times[index]);
    ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
    const timeWidth = ctx.measureText(timeText).width + 14;
    const badgeX = clamp(snapX - timeWidth / 2, layout.plotLeft, layout.plotRight - timeWidth);
    ctx.fillStyle = COLORS.badge;
    ctx.fillRect(badgeX, this.height - layout.padBottom + 1, timeWidth, layout.padBottom - 2);
    ctx.fillStyle = this.ui.strong;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeText, badgeX + timeWidth / 2, this.height - layout.padBottom / 2);

    let valueText = '';
    if (y <= layout.candleRect.y + layout.candleRect.h) {
      valueText = this.priceLabel(geom.toPrice(y));
    } else if (layout.volumeRect.h && y <= layout.volumeRect.y + layout.volumeRect.h) {
      const ratio = (layout.volumeRect.y + layout.volumeRect.h - y) / layout.volumeRect.h;
      valueText = formatCompact(Math.max(0, ratio) * geom.volumeMax);
    } else {
      for (let p = 0; p < layout.separateRect.length; p++) {
        const rect = layout.separateRect[p];
        if (y < rect.y || y > rect.y + rect.h) continue;
        const indicator = layout.separate[p];
        const extent = geom.paneExtents?.[p] || this.paneExtent(indicator);
        const scale = this.axisScale(extent, rect.y, rect.h);
        const digits = Number.isFinite(indicator.precision) ? indicator.precision : 2;
        valueText = this.priceLabel(scale.toPrice(y), digits);
        break;
      }
    }

    if (valueText) {
      const width = Math.min(layout.padRight - 2, Math.max(44, ctx.measureText(valueText).width + 12));
      ctx.fillStyle = COLORS.badge;
      ctx.fillRect(layout.plotRight + 1, y - 9, width, 18);
      ctx.fillStyle = this.ui.strong;
      ctx.textAlign = 'center';
      ctx.fillText(valueText, layout.plotRight + 1 + width / 2, y);
    }
    ctx.restore();
  }

  drawDrawingPreview(ctx, geom) {
    const preview = { ...this.pendingDrawing, id: 'preview' };
    ctx.save();
    ctx.globalAlpha = 0.9;
    this.drawDrawing(ctx, preview, geom, false);
    ctx.restore();
  }

  /* ------------------------------------------------------------- events */

  bindEvents() {
    // Pointer events cover mouse, touch and pen with the same pan/zoom logic.
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    window.addEventListener('pointercancel', (event) => this.onPointerUp(event));
    this.canvas.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    this.canvas.addEventListener('dblclick', (event) => {
      const geom = this.geom;
      const point = this.mousePoint(event);
      if (
        geom &&
        point.x > geom.layout.plotRight &&
        point.y >= geom.layout.candleRect.y &&
        point.y <= geom.layout.candleRect.y + geom.layout.candleRect.h
      ) {
        this.resetPriceScale();
        return;
      }
      this.resetView();
    });
    this.canvas.addEventListener('pointerleave', () => {
      if (this.panning || this.axisDrag || this.timeDrag || this.dragging || this.pendingDrawing) return;
      this.mouse.inside = false;
      this.invalidateOverlay();
    });
  }

  mousePoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const geom = this.geom;
    if (!geom) return;
    const point = this.mousePoint(event);
    this.stopMomentum();
    if (event.pointerType === 'touch') {
      event.preventDefault();
      this.pointers.set(event.pointerId, point);
      // Two fingers mean pinch: cancel any one-finger pan first.
      if (this.pointers.size === 2) {
        this.beginPinch();
        return;
      }
      if (this.pointers.size > 2) return;
    } else {
      // Keep receiving the drag even when the pointer leaves the canvas.
      try {
        this.canvas.setPointerCapture?.(event.pointerId);
      } catch {
        /* capture is best-effort */
      }
    }
    const { layout } = geom;

    // The price axis is the only place that rescales prices, exactly like the
    // TradingView scale: the value under the finger stays under the finger and
    // the chart never moves sideways from here.
    if (point.x > layout.plotRight) {
      if (
        point.y >= layout.candleRect.y &&
        point.y <= layout.candleRect.y + layout.candleRect.h
      ) {
        const extent = this.manualScale || geom.extent;
        this.axisDrag = {
          pointerId: event.pointerId,
          startY: point.y,
          top: layout.candleRect.y,
          startMin: extent.min,
          startMax: extent.max,
          anchor: geom.toPrice(point.y),
        };
        this.canvas.style.cursor = 'ns-resize';
      }
      return;
    }
    // The time axis below the panes stretches or compresses time only, the
    // counterpart of the price axis gesture and of TradingView's bottom scale.
    if (point.y > this.lastPaneBottom(layout)) {
      if (point.x < layout.plotLeft) return;
      const { offset, count } = this.visible();
      const ratio = clamp((point.x - layout.plotLeft) / Math.max(1, layout.usableWidth), 0, 1);
      this.timeDrag = {
        pointerId: event.pointerId,
        startX: point.x,
        startCount: count,
        anchor: offset + ratio * count,
      };
      this.canvas.style.cursor = 'ew-resize';
      return;
    }
    if (point.x < layout.plotLeft) return;
    if (point.y < layout.padTop) return;

    if (this.tool === 'eraser') {
      const hit = this.hitTestDrawing(point.x, point.y);
      if (hit && !hit.locked) {
        this.drawings = this.drawings.filter((item) => item.id !== hit.id);
        this.emitDrawings();
        this.invalidate();
      }
      return;
    }

    if (DRAW_TOOLS.has(this.tool) && this.tool !== 'eraser') {
      const dataPoint = this.pointFromPixel(point.x, point.y);
      if (!dataPoint) return;
      if (this.tool === 'hline') {
        const drawing = this.newDrawing('hline', dataPoint);
        drawing.p2 = null;
        this.drawings.push(drawing);
        this.emitDrawings();
        this.setTool('cursor');
        this.invalidate();
        return;
      }
      this.pendingDrawing = this.newDrawing(this.tool, dataPoint);
      this.invalidateOverlay();
      return;
    }

    // Clicking an indicator name in the legend opens its settings, the same
    // affordance the TradingView legend has.
    const legend = this.legendHitAt(point.x, point.y);
    if (legend) {
      this.onLegendClick?.(legend.id);
      return;
    }

    const hit = this.hitTestDrawing(point.x, point.y);
    this.selectedId = hit ? hit.id : null;
    if (hit) {
      // Position tools can be dragged by their levels; a plain tap opens their
      // settings, the same way tapping an indicator opens its dialog.
      this.dragging = this.beginDrawingDrag(hit, point);
      this.invalidate();
      return;
    }

    this.beginPan(event.pointerId, point);
  }

  /** Start one-finger panning from a pointer position. */
  beginPan(pointerId, point) {
    const geom = this.geom;
    if (!geom) return;
    const scale = this.manualScale || geom.extent;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.panning = {
      pointerId,
      startX: point.x,
      startY: point.y,
      lastX: point.x,
      lastY: point.y,
      lastT: now,
      vx: 0,
      vy: 0,
      startOffset: this.view.offset,
      startMin: scale.min,
      startMax: scale.max,
      count: this.view.count,
      axisHeight: Math.max(1, geom.layout.candleRect.h),
      plotsWidth: Math.max(1, geom.layout.usableWidth),
    };
    this.canvas.style.cursor = 'grabbing';
  }

  /** Momentum (kinetic) scrolling after a fling, like TradingView's chart. */
  startMomentum() {
    const pan = this.panning;
    if (!pan) return;
    if (Math.hypot(pan.vx, pan.vy) < 0.12) return;
    const momentum = { vx: pan.vx, vy: pan.vy };
    this.momentum = momentum;
    const step = () => {
      if (this.momentum !== momentum) return;
      const geom = this.geom;
      const { count } = this.visible();
      const width = geom ? Math.max(1, geom.layout.usableWidth) : pan.plotsWidth;
      const height = geom ? Math.max(1, geom.layout.candleRect.h) : pan.axisHeight;
      this.view.offset = this.clampOffset(
        this.view.offset - ((momentum.vx * 16) / width) * count,
        count,
      );
      const scale = this.manualScale || (geom ? geom.extent : null);
      const dy = momentum.vy * 16;
      if (scale && Math.abs(dy) > 0.2) {
        const shift = (dy / height) * (scale.max - scale.min);
        this.manualScale = { min: scale.min + shift, max: scale.max + shift };
      }
      this.invalidate();
      momentum.vx *= 0.92;
      momentum.vy *= 0.92;
      if (Math.abs(momentum.vx) < 0.02 && Math.abs(momentum.vy) < 0.02) {
        this.momentum = null;
        return;
      }
      this.raf(step);
    };
    this.raf(step);
  }

  stopMomentum() {
    this.momentum = null;
  }

  onPointerMove(event) {
    const point = this.mousePoint(event);
    if (event.pointerType === 'touch') {
      if (this.pointers.has(event.pointerId)) this.pointers.set(event.pointerId, point);
      if (this.pinch) {
        event.preventDefault();
        this.updatePinch();
        return;
      }
    }
    this.mouse.x = point.x;
    this.mouse.y = point.y;
    this.mouse.inside =
      point.x >= 0 && point.y >= 0 && point.x <= this.width && point.y <= this.height;
    const geom = this.geom;

    if (this.axisDrag && geom) {
      // Price scale drag: the price grabbed on the axis stays pinned under the
      // pointer while the range grows or shrinks around it. Drag up to zoom in,
      // down to zoom out, just like dragging the TradingView price scale.
      const drag = this.axisDrag;
      const dy = point.y - drag.startY;
      const range = drag.startMax - drag.startMin;
      const ratio = clamp((drag.startY - drag.top) / Math.max(1, geom.layout.candleRect.h), 0, 1);
      const factor = Math.exp(clamp(dy, -800, 800) * 0.004);
      const nextRange = Math.max(range * factor, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: drag.anchor - (1 - ratio) * nextRange,
        max: drag.anchor + ratio * nextRange,
      };
      this.invalidate();
      return;
    }

    if (this.timeDrag && geom) {
      const drag = this.timeDrag;
      const dx = point.x - drag.startX;
      const factor = Math.exp(clamp(dx, -800, 800) * 0.004);
      const nextCount = clamp(drag.startCount / factor, MIN_BARS, Math.max(MIN_BARS, this.count));
      const ratio = clamp(
        (drag.startX - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth),
        0,
        1,
      );
      this.view.count = nextCount;
      this.view.offset = this.clampOffset(drag.anchor - ratio * nextCount, nextCount);
      this.invalidate();
      return;
    }

    if (this.dragging && geom) {
      this.dragDrawing(point, geom);
      return;
    }

    if (this.pendingDrawing && geom) {
      const dataPoint = this.pointFromPixel(point.x, point.y);
      if (dataPoint) this.pendingDrawing.p2 = dataPoint;
      this.invalidateOverlay();
      return;
    }

    if (this.panning && geom) {
      const pan = this.panning;
      const dx = point.x - pan.startX;
      const dy = point.y - pan.startY;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dt = Math.max(1, now - pan.lastT);
      pan.vx = pan.vx * 0.65 + ((point.x - pan.lastX) / dt) * 0.35;
      pan.vy = pan.vy * 0.65 + ((point.y - pan.lastY) / dt) * 0.35;
      pan.lastX = point.x;
      pan.lastY = point.y;
      pan.lastT = now;
      // Time and price move together, one pixel of cursor movement per pixel
      // of chart: the plot follows the pointer freely on both axes.
      const bars = (dx / pan.plotsWidth) * pan.count;
      this.view.offset = this.clampOffset(pan.startOffset - bars, pan.count);
      if (Math.abs(dy) >= 1) {
        const range = pan.startMax - pan.startMin;
        const shift = (dy / pan.axisHeight) * range;
        this.manualScale = {
          min: pan.startMin + shift,
          max: pan.startMax + shift,
        };
      }
      this.invalidate();
      return;
    }

    if (geom) {
      const overAxis =
        point.x > geom.layout.plotRight &&
        point.y >= geom.layout.candleRect.y &&
        point.y <= geom.layout.candleRect.y + geom.layout.candleRect.h;
      const overTimeAxis =
        point.x >= geom.layout.plotLeft && point.y > this.lastPaneBottom(geom.layout);
      const grabbable =
        this.tool === 'cursor' && !overAxis && !overTimeAxis && this.hitTestDrawing(point.x, point.y);
      this.canvas.style.cursor = this.legendHitAt(point.x, point.y)
        ? 'pointer'
        : overAxis
          ? 'ns-resize'
          : overTimeAxis
            ? 'ew-resize'
            : grabbable
              ? 'move'
              : this.tool === 'cursor'
                ? 'crosshair'
                : 'copy';
    }

    this.invalidateOverlay();
  }

  onPointerUp(event) {
    // One code path for mouse and touch: the old touch-only branch left the
    // axis drag and the pending drawing stuck after the finger lifted, which
    // made the chart pan in reverse and the price axis keep rescaling.
    if (event.pointerType === 'touch') {
      this.pointers.delete(event.pointerId);
      if (this.pinch) {
        this.pinch = null;
        // Lifting one finger of a pinch hands the gesture back to the finger
        // that is still down, so the chart keeps following it without a jump.
        const remaining = [...this.pointers.entries()][0];
        if (remaining) {
          this.beginPan(remaining[0], remaining[1]);
          return;
        }
      }
    }
    try {
      if (this.canvas.hasPointerCapture?.(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* capture may already be gone */
    }
    if (this.axisDrag) {
      this.axisDrag = null;
      this.canvas.style.cursor = this.tool === 'cursor' ? 'crosshair' : 'copy';
      return;
    }
    if (this.timeDrag) {
      this.timeDrag = null;
      this.canvas.style.cursor = this.tool === 'cursor' ? 'crosshair' : 'copy';
      return;
    }
    if (this.pendingDrawing) {
      this.finalizeDrawing();
      return;
    }
    if (this.dragging) {
      const drag = this.dragging;
      const drawing = this.getDrawing(drag.drawingId);
      if (drag.moved && drawing && (drawing.type === 'longpos' || drawing.type === 'shortpos')) {
        drawing.p1 = { ...drawing.p1, index: Math.round(drawing.p1.index) };
        if (drawing.p2) drawing.p2 = { ...drawing.p2, index: Math.round(drawing.p2.index) };
        if (drawing.levels) drawing.levels = { ...drawing.levels };
      }
      this.dragging = null;
      if (drag.moved) this.emitDrawings();
      else this.onDrawingClick?.(drag.drawingId);
      this.invalidate();
      return;
    }
    if (this.panning) {
      this.startMomentum();
      this.panning = null;
      this.canvas.style.cursor = this.tool === 'cursor' ? 'crosshair' : 'copy';
    }
  }

  /** Start a two-finger pinch: horizontal spread zooms time, vertical spread
   *  zooms the price scale, both anchored on the pinch centre. */
  beginPinch() {
    const points = [...this.pointers.values()];
    if (points.length < 2) return;
    const geom = this.geom;
    this.panning = null;
    this.axisDrag = null;
    this.timeDrag = null;
    this.dragging = null;
    this.pendingDrawing = null;
    const [a, b] = points;
    const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const { offset, count } = this.visible();
    const scale = this.manualScale || (geom ? geom.extent : null);
    const ratio = geom
      ? clamp((centre.x - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth), 0, 1)
      : 0.5;
    const priceRatio = geom
      ? clamp((centre.y - geom.layout.candleRect.y) / Math.max(1, geom.layout.candleRect.h), 0, 1)
      : 0.5;
    this.pinch = {
      startDx: Math.max(1, Math.abs(a.x - b.x)),
      startDy: Math.max(1, Math.abs(a.y - b.y)),
      startCount: count,
      // The bar and the price under the pinch centre stay under the fingers
      // while they spread, shrink or slide, which is what makes the gesture
      // feel like TradingView instead of a jumpy zoom.
      anchor: offset + ratio * count,
      ratio,
      startScale: scale ? { min: scale.min, max: scale.max } : null,
      priceRatio,
      priceAnchor: scale ? scale.max - priceRatio * (scale.max - scale.min) : null,
    };
  }

  updatePinch() {
    const points = [...this.pointers.values()];
    if (points.length < 2 || !this.pinch) return;
    const [a, b] = points;
    const dx = Math.max(1, Math.abs(a.x - b.x));
    const dy = Math.max(1, Math.abs(a.y - b.y));
    const pinch = this.pinch;
    const total = this.count;
    const geom = this.geom;
    const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const ratio = geom
      ? clamp((centre.x - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth), 0, 1)
      : pinch.ratio;
    if (total) {
      const nextCount = clamp(pinch.startCount * (pinch.startDx / dx), MIN_BARS, total);
      this.view.count = nextCount;
      // Re-anchoring on the live centre lets the same gesture zoom and slide.
      this.view.offset = this.clampOffset(pinch.anchor - ratio * nextCount, nextCount);
    }
    if (pinch.startScale && Number.isFinite(pinch.priceAnchor) && geom) {
      const range = pinch.startScale.max - pinch.startScale.min;
      const nextRange = Math.max(range * (pinch.startDy / dy), Math.abs(range) * 1e-4, 1e-9);
      const priceRatio = clamp(
        (centre.y - geom.layout.candleRect.y) / Math.max(1, geom.layout.candleRect.h),
        0,
        1,
      );
      this.manualScale = {
        min: pinch.priceAnchor - (1 - priceRatio) * nextRange,
        max: pinch.priceAnchor + priceRatio * nextRange,
      };
    }
    this.invalidate();
  }

  onWheel(event) {
    const geom = this.geom;
    if (!geom) return;
    const point = this.mousePoint(event);
    const { layout } = geom;

    // Shift+wheel zooms the price scale around the cursor without leaving the
    // plot, so the chart scales freely on both axes like it does on the axis.
    if (
      event.shiftKey &&
      point.x >= layout.plotLeft &&
      point.x <= layout.plotRight &&
      point.y >= layout.candleRect.y &&
      point.y <= layout.candleRect.y + layout.candleRect.h
    ) {
      event.preventDefault();
      const extent = this.manualScale || geom.extent;
      const range = extent.max - extent.min;
      const ratio = clamp((point.y - layout.candleRect.y) / Math.max(1, layout.candleRect.h), 0, 1);
      const anchor = extent.max - ratio * range;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY || event.deltaX;
      const factor = Math.exp(delta * 0.0016);
      const newRange = Math.max(range * factor, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: anchor - (1 - ratio) * newRange,
        max: anchor + ratio * newRange,
      };
      this.invalidate();
      return;
    }

    // Wheel over the price axis zooms the price scale instead of time.
    if (point.x > layout.plotRight) {
      if (point.y < layout.candleRect.y || point.y > layout.candleRect.y + layout.candleRect.h) {
        return;
      }
      event.preventDefault();
      const extent = this.manualScale || geom.extent;
      const range = extent.max - extent.min;
      const centre = (extent.min + extent.max) / 2;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const factor = Math.exp(delta * 0.0016);
      const newRange = Math.max(range * factor, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: centre - newRange / 2,
        max: centre + newRange / 2,
      };
      this.invalidate();
      return;
    }
    if (point.x < layout.plotLeft) return;
    event.preventDefault();
    const total = this.count;
    const { offset, count } = this.visible();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const factor = Math.exp(delta * 0.0016);
    const newCount = clamp(count * factor, MIN_BARS, total);
    const ratio = clamp((point.x - geom.layout.plotLeft) / geom.layout.usableWidth, 0, 1);
    const anchor = offset + ratio * count;
    this.view.count = newCount;
    this.view.offset = this.clampOffset(anchor - ratio * newCount, newCount);
    this.invalidate();
  }

  zoomBy(factor) {
    const total = this.count;
    if (!total) return;
    const { offset, count } = this.visible();
    const center = offset + count / 2;
    const newCount = clamp(count * factor, MIN_BARS, total);
    this.view.count = newCount;
    this.view.offset = this.clampOffset(center - newCount / 2, newCount);
    this.invalidate();
  }

  scrollBy(direction) {
    const total = this.count;
    if (!total) return;
    const { offset, count } = this.visible();
    const step = Math.max(1, Math.round(count * 0.25));
    this.view.offset = this.clampOffset(offset + direction * step, count);
    this.invalidate();
  }

  snapshot() {
    return this.canvas.toDataURL('image/png');
  }
}
