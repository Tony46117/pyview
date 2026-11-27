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
const DRAW_TOOLS = new Set(['trendline', 'hline', 'rect', 'fib', 'measure', 'eraser']);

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
    this.indicators = [];
    this.drawings = [];
    this.tool = 'cursor';
    this.selectedId = null;
    this.pendingDrawing = null;
    this.dragging = null;
    this.panning = null;
    this.manualScale = null;
    this.axisDrag = null;
    this.lastPrice = null;
    this.mouse = { x: null, y: null, inside: false };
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

    this.onRenderStats = null;
    this.onDrawingsChange = null;
    this.onToolChange = null;

    this.raf =
      typeof requestAnimationFrame === 'function'
        ? (callback) => requestAnimationFrame(callback)
        : (callback) => setTimeout(callback, 16);

    this.bindEvents();
    if (typeof ResizeObserver !== 'undefined' && baseCanvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(baseCanvas.parentElement);
    }
    globalThis.window?.addEventListener?.('resize', () => this.resize());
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
    this.formatters = this.buildFormatters(this.meta.timezone || 'UTC');
    this.precision = this.pickPrecision(total ? this.close[total - 1] : 1, this.meta);
    this.labelCache.clear();
    this.heikin = null;
    this.lastPrice = null;

    if (preserveView && previous > 0) {
      const added = total - previous;
      this.view = { offset: this.view.offset + Math.max(0, added), count: this.view.count };
    } else {
      this.autoView();
      this.manualScale = null;
    }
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
    this.selectedId = null;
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
    this.drawings = this.drawings.filter((item) => item.id !== this.selectedId);
    this.selectedId = null;
    this.emitDrawings();
    this.invalidate();
  }

  clearDrawings() {
    this.drawings = [];
    this.selectedId = null;
    this.pendingDrawing = null;
    this.emitDrawings();
    this.invalidate();
  }

  emitDrawings() {
    this.onDrawingsChange?.(this.drawings);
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
    this.width = Math.max(120, Math.floor(rect.width));
    this.height = Math.max(120, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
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
    const step = niceStep(extent.max - extent.min, clamp(layout.candleRect.h / 52, 3, 9));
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

    ctx.fillStyle = this.ui.base;
    for (let price = first; price <= extent.max; price += step) {
      const y = Math.round(toY(price)) + 0.5;
      if (y < layout.candleRect.y - 1 || y > layout.candleRect.y + layout.candleRect.h + 1) continue;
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

    const bodyWidth = Math.max(1, Math.floor(geom.barWidth * 0.66));
    const wicks = { up: [], down: [] };
    // Flat [left, top, width, height] quads per side so 190 bars need two
    // fills and at most two strokes instead of one call per candle.
    const bodies = { up: [], down: [] };
    for (let i = start; i < end; i++) {
      const up = source.close[i] >= source.open[i];
      const side = up ? 'up' : 'down';
      const x = geom.xOf(i);
      const openY = geom.toY(source.open[i]);
      const closeY = geom.toY(source.close[i]);
      const top = Math.round(Math.min(openY, closeY));
      const height = Math.max(1, Math.round(Math.abs(closeY - openY)));
      bodies[side].push(Math.round(x - bodyWidth / 2), top, bodyWidth, height);
      if (wickVisible) wicks[side].push(x, geom.toY(source.high[i]), geom.toY(source.low[i]));
    }

    // Wicks sit behind the bodies so a differently coloured wick never draws
    // a line through the candle body.
    if (wickVisible) {
      for (const side of ['up', 'down']) {
        const list = wicks[side];
        if (!list.length) continue;
        ctx.strokeStyle = side === 'up' ? upWick : downWick;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 3) {
          const x = Math.round(list[i]) + 0.5;
          ctx.moveTo(x, list[i + 1]);
          ctx.lineTo(x, list[i + 2]);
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
  }

  drawDrawing(ctx, drawing, geom, selected) {
    const { xOf, toY } = geom;
    const colour = selected ? '#ffffff' : COLORS.drawing;
    const x1 = xOf(drawing.p1.index);
    const y1 = toY(drawing.p1.price);
    const p2 = drawing.p2 || drawing.p1;
    const x2 = xOf(p2.index);
    const y2 = toY(p2.price);
    ctx.lineWidth = selected ? 2 : 1.4;
    ctx.strokeStyle = colour;
    ctx.fillStyle = 'rgba(240, 185, 11, 0.08)';

    if (drawing.type === 'hline') {
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(geom.layout.plotLeft, y1);
      ctx.lineTo(geom.layout.plotRight, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      this.axisTag(ctx, geom, y1, this.priceLabel(drawing.p1.price), colour);
      return;
    }

    if (drawing.type === 'trendline' || drawing.type === 'measure') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (selected) {
        ctx.fillStyle = colour;
        for (const [x, y] of [[x1, y1], [x2, y2]]) {
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (drawing.type === 'measure') {
        const diff = p2.price - drawing.p1.price;
        const pct = drawing.p1.price ? (diff / drawing.p1.price) * 100 : 0;
        const bars = Math.round(p2.index - drawing.p1.index);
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

    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);

    if (drawing.type === 'rect') {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.strokeRect(left, top, right - left, bottom - top);
      return;
    }

    if (drawing.type === 'fib') {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.strokeRect(left, top, right - left, bottom - top);
      ctx.font = '10px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const ratio of FIB_LEVELS) {
        const price = drawing.p1.price + (p2.price - drawing.p1.price) * ratio;
        const y = toY(price);
        ctx.strokeStyle = ratio === 0 || ratio === 1 ? colour : 'rgba(240, 185, 11, 0.6)';
        ctx.lineWidth = 1;
        ctx.setLineDash(ratio === 0 || ratio === 1 ? [] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(`${ratio.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}  ${this.priceLabel(price)}`, right - 4, y - 7);
      }
    }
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
    return {
      index: clamp(index, -20, this.count + 20),
      price: geom.toPrice(y),
    };
  }

  hitTestDrawing(x, y) {
    const geom = this.geom;
    if (!geom || !this.drawings.length) return null;
    for (let i = this.drawings.length - 1; i >= 0; i--) {
      const drawing = this.drawings[i];
      const x1 = geom.xOf(drawing.p1.index);
      const y1 = geom.toY(drawing.p1.price);
      const point = drawing.p2 || drawing.p1;
      const x2 = geom.xOf(point.index);
      const y2 = geom.toY(point.price);
      if (drawing.type === 'hline') {
        if (Math.abs(y - y1) <= 5) return drawing;
      } else if (drawing.type === 'trendline' || drawing.type === 'measure') {
        if (distanceToSegment(x, y, x1, y1, x2, y2) <= 6) return drawing;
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
    if (!visible) {
      this.invalidateOverlay();
      return;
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

    let x = geom.layout.plotLeft + 8;
    let y = geom.layout.candleRect.y + 14;
    const put = (text, fill = this.ui.base, gap = 8) => {
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width + gap;
    };

    put(`${this.meta.symbol || ''} · ${this.meta.intervalLabel || this.meta.interval || ''}`, this.ui.strong, 6);
    if (this.meta.exchange) {
      put(`· ${this.meta.exchange}`, this.ui.muted, 10);
    }
    const dateLabel =
      this.meta.interval === '1d' || this.meta.interval === '1wk' || this.meta.interval === '1mo'
        ? this.formatCached('dayYear', this.times[index])
        : this.formatCached('full', this.times[index]);
    put(dateLabel, this.ui.base, 12);
    put(`O ${this.priceLabel(this.open[index])}`, this.ui.strong);
    put(`H ${this.priceLabel(this.high[index])}`, this.ui.strong);
    put(`L ${this.priceLabel(this.low[index])}`, this.ui.strong);
    put(`C ${this.priceLabel(this.close[index])}`, colour);
    const sign = change >= 0 ? '+' : '';
    put(`${sign}${this.priceLabel(change)} (${sign}${percent.toFixed(2)}%)`, colour, 12);

    let legendY = y + 16;
    for (const indicator of this.indicators) {
      if (indicator.pane === 'separate') continue;
      let lx = geom.layout.plotLeft + 8;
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
      legendY += 15;
    }

    for (let p = 0; p < geom.layout.separate.length; p++) {
      const indicator = geom.layout.separate[p];
      const rect = geom.layout.separateRect[p];
      const digits = clamp(Number.isFinite(indicator.precision) ? indicator.precision : 2, 0, 8);
      let lx = rect.x + 8;
      const ly = rect.y + 11;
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
    }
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
      if (this.panning || this.axisDrag || this.pendingDrawing) return;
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
    // Keep receiving the drag even when the pointer leaves the canvas.
    try {
      this.canvas.setPointerCapture?.(event.pointerId);
    } catch {
      /* capture is best-effort */
    }
    const { layout } = geom;

    // Dragging the price axis adjusts the visible price range.
    if (point.x > layout.plotRight) {
      if (
        point.y >= layout.candleRect.y &&
        point.y <= layout.candleRect.y + layout.candleRect.h
      ) {
        const extent = this.manualScale || geom.extent;
        this.manualScale = { min: extent.min, max: extent.max };
        this.axisDrag = {
          startY: point.y,
          startMin: extent.min,
          startMax: extent.max,
          height: Math.max(1, layout.candleRect.h),
        };
        this.canvas.style.cursor = 'ns-resize';
      }
      return;
    }
    if (point.x < layout.plotLeft) return;
    if (point.y < layout.padTop || point.y > this.lastPaneBottom(layout)) return;

    if (this.tool === 'eraser') {
      const hit = this.hitTestDrawing(point.x, point.y);
      if (hit) {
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

    const hit = this.hitTestDrawing(point.x, point.y);
    this.selectedId = hit ? hit.id : null;
    if (hit) {
      this.invalidate();
      return;
    }

    const scale = this.manualScale || geom.extent;
    this.panning = {
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      startOffset: this.view.offset,
      startMin: scale.min,
      startMax: scale.max,
      count: this.view.count,
      axisHeight: Math.max(1, layout.candleRect.h),
      plotsWidth: Math.max(1, layout.usableWidth),
    };
    this.canvas.style.cursor = 'grabbing';
  }

  onPointerMove(event) {
    const point = this.mousePoint(event);
    this.mouse.x = point.x;
    this.mouse.y = point.y;
    this.mouse.inside =
      point.x >= 0 && point.y >= 0 && point.x <= this.width && point.y <= this.height;
    const geom = this.geom;

    if (this.axisDrag && geom) {
      // Price scale drag is zoom-only: the centre never translates, the range
      // grows or shrinks around it. This is the scale behaviour TradingView
      // uses; the chart itself stays anchored while you drag.
      const dy = point.y - this.axisDrag.startY;
      const range = this.axisDrag.startMax - this.axisDrag.startMin;
      const centre = (this.axisDrag.startMin + this.axisDrag.startMax) / 2;
      const factor = Math.exp(clamp(dy, -600, 600) * 0.0045);
      const nextRange = Math.max(range * factor, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: centre - nextRange / 2,
        max: centre + nextRange / 2,
      };
      this.invalidate();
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
      this.canvas.style.cursor = overAxis
        ? 'ns-resize'
        : this.tool === 'cursor'
          ? 'crosshair'
          : 'copy';
    }

    this.invalidateOverlay();
  }

  onPointerUp(event) {
    try {
      if (this.canvas.hasPointerCapture?.(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* capture may already be gone */
    }
    if (this.axisDrag) {
      this.axisDrag = null;
      this.canvas.style.cursor = 'crosshair';
      return;
    }
    if (this.pendingDrawing) {
      this.finalizeDrawing();
      return;
    }
    if (this.panning) {
      this.panning = null;
      this.canvas.style.cursor = this.tool === 'cursor' ? 'crosshair' : 'copy';
    }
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
