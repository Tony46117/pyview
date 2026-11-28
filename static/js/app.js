var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/chart.ts
var COLORS = {
  background: "#131722",
  grid: "#1e2430",
  border: "#2a2e39",
  text: "#9aa4b8",
  textStrong: "#dfe4ee",
  textMuted: "#787b86",
  crosshair: "#7c8798",
  badge: "#3a3f4b",
  volumeUp: "rgba(38, 166, 154, 0.45)",
  volumeDown: "rgba(239, 83, 80, 0.45)",
  drawing: "#f0b90b"
};
var MIN_BARS = 12;
var MAX_PANES = 4;
var FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
var DRAW_TOOLS = /* @__PURE__ */ new Set([
  "trendline",
  "hline",
  "rect",
  "fib",
  "measure",
  "longpos",
  "shortpos",
  "frvp",
  "eraser"
]);
var POSITION_DEFAULTS = {
  accountSize: 1e4,
  riskPercent: 1,
  lotSize: 1,
  leverage: 1,
  qtyPrecision: 2
};
var POSITION_BARS = 24;
var POSITION_TYPES = /* @__PURE__ */ new Set(["longpos", "shortpos"]);
var clamp = (value, min, max) => Math.min(Math.max(value, min), max);
var alphaCache = /* @__PURE__ */ new Map();
function withAlpha(hex, alpha) {
  const key = `${hex}|${alpha}`;
  const hit = alphaCache.get(key);
  if (hit !== void 0) return hit;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
  if (!match) return hex;
  const value = `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`;
  if (alphaCache.size > 256) alphaCache.clear();
  alphaCache.set(key, value);
  return value;
}
var uiCache = /* @__PURE__ */ new Map();
function uiColorsFor(background) {
  const key = String(background || "");
  const hit = uiCache.get(key);
  if (hit) return hit;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(key);
  let luminance = 0.09;
  if (match) {
    luminance = (0.2126 * parseInt(match[1], 16) + 0.7152 * parseInt(match[2], 16) + 0.0722 * parseInt(match[3], 16)) / 255;
  }
  const colors = luminance > 0.55 ? { base: "#5d606b", strong: "#131722", muted: "#787b86" } : { base: "#9aa4b8", strong: "#dfe4ee", muted: "#787b86" };
  if (uiCache.size > 32) uiCache.clear();
  uiCache.set(key, colors);
  return colors;
}
var numberFormats = /* @__PURE__ */ new Map();
function numberFormat(digits) {
  let formatter = numberFormats.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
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
var digitsForStep = (step) => !Number.isFinite(step) || step <= 0 ? 2 : clamp(Math.ceil(-Math.log10(step)), 0, 8);
function formatCompact(value) {
  if (!Number.isFinite(value)) return "\u2014";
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
var Chart = class {
  constructor(baseCanvas, overlayCanvas) {
    this.canvas = baseCanvas;
    this.ctx = baseCanvas.getContext("2d");
    this.overlay = overlayCanvas;
    this.octx = overlayCanvas.getContext("2d");
    this.options = {
      chartType: "candles",
      logScale: false,
      showGrid: true,
      background: "#131722",
      gridColor: "#1e2430",
      upColor: "#26a69a",
      downColor: "#ef5350",
      upBorderColor: "#26a69a",
      downBorderColor: "#ef5350",
      upWickColor: "#26a69a",
      downWickColor: "#ef5350",
      borderVisible: true,
      wickVisible: true,
      lineColor: "#4c9aff"
    };
    this.ui = uiColorsFor(this.options.background);
    this.volumeVisible = true;
    this.meta = {};
    this.indicators = [];
    this.drawings = [];
    this.tool = "cursor";
    this.selectedId = null;
    this.pendingDrawing = null;
    this.dragging = null;
    this.panning = null;
    this.manualScale = null;
    this.axisDrag = null;
    this.timeDrag = null;
    this.lastPrice = null;
    this.mouse = { x: null, y: null, inside: false };
    this.pointers = /* @__PURE__ */ new Map();
    this.pinch = null;
    this.momentum = null;
    this.legendHits = [];
    this.onLegendClick = null;
    this.profileCache = /* @__PURE__ */ new WeakMap();
    this.outcomeCache = /* @__PURE__ */ new WeakMap();
    this.width = 10;
    this.height = 10;
    this.count = 0;
    this.view = { offset: 0, count: 120 };
    this.chartShift = 10;
    this.precision = 5;
    this.geom = null;
    this.needsBase = true;
    this.needsOverlay = true;
    this.frame = null;
    this.labelCache = /* @__PURE__ */ new Map();
    this.heikin = null;
    this.barStepCache = null;
    this.onRenderStats = null;
    this.onDrawingsChange = null;
    this.onToolChange = null;
    this.onDrawingClick = null;
    this.raf = typeof requestAnimationFrame === "function" ? (callback) => requestAnimationFrame(callback) : (callback) => setTimeout(callback, 16);
    this.bindEvents();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      for (const element of [baseCanvas.parentElement, document.documentElement]) {
        if (element) this.resizeObserver.observe(element);
      }
    }
    const watch = globalThis.window;
    watch?.addEventListener?.("resize", () => this.resize());
    watch?.addEventListener?.("orientationchange", () => this.resize());
    document.addEventListener("fullscreenchange", () => this.resize());
    watch?.visualViewport?.addEventListener?.("resize", () => this.resize());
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
    this.formatters = this.buildFormatters(this.meta.timezone || "UTC");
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
    const last2 = oldCount - 1;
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
    this.syncDrawingAnchors();
    if (this.selectedId && !this.drawings.some((item) => item.id === this.selectedId)) {
      this.selectedId = null;
    }
    this.invalidate();
  }
  getDrawings() {
    return this.drawings;
  }
  setTool(tool) {
    this.tool = tool || "cursor";
    this.pendingDrawing = null;
    this.canvas.style.cursor = this.tool === "cursor" ? "crosshair" : "copy";
    this.onToolChange?.(this.tool);
    this.invalidateOverlay();
  }
  cancelAction() {
    this.pendingDrawing = null;
    this.selectedId = null;
    this.setTool("cursor");
    this.invalidate();
  }
  deleteSelected() {
    if (!this.selectedId) return;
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
      count: visible
    };
  }
  /** Chart shift: how many empty bar slots sit right of the newest candle. */
  setChartShift(bars) {
    const next = clamp(Math.round(Number(bars) || 0), 0, 60);
    if (next === this.chartShift) return;
    const total = this.count;
    const wasPinned = total ? Math.abs(this.view.offset + this.view.count - total - this.chartShift) < 1.5 : true;
    this.chartShift = next;
    if (total) {
      const offset = wasPinned ? this.view.count >= total ? 0 : Math.max(0, total - this.view.count + next) : this.view.offset;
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
    return 5;
  }
  buildFormatters(timezone) {
    const safe = (options) => {
      try {
        return new Intl.DateTimeFormat("en-US", { timeZone: timezone, ...options });
      } catch {
        return new Intl.DateTimeFormat("en-US", options);
      }
    };
    return {
      time: safe({ hour: "2-digit", minute: "2-digit", hour12: false }),
      day: safe({ month: "short", day: "numeric" }),
      dayYear: safe({ month: "short", day: "numeric", year: "numeric" }),
      month: safe({ month: "short", year: "2-digit" }),
      full: safe({
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }),
      dayKey: safe({ year: "numeric", month: "2-digit", day: "2-digit" })
    };
  }
  formatCached(kind, time) {
    const key = `${kind}|${time}`;
    const cached = this.labelCache.get(key);
    if (cached) return cached;
    const formatter = this.formatters?.[kind] || this.formatters?.time;
    const value = formatter ? formatter.format(time) : "";
    if (this.labelCache.size > 6e3) this.labelCache.clear();
    this.labelCache.set(key, value);
    return value;
  }
  isIntraday() {
    return ["1m", "5m", "15m", "30m", "1h"].includes(this.meta.interval);
  }
  priceLabel(value, digits = this.precision) {
    if (!Number.isFinite(value)) return "\u2014";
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
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    for (const canvas of [this.canvas, this.overlay]) {
      canvas.width = Math.floor(this.width * dpr);
      canvas.height = Math.floor(this.height * dpr);
      canvas.style.width = `${this.width}px`;
      canvas.style.height = `${this.height}px`;
      canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.invalidate();
  }
  layout() {
    const padLeft = 38;
    const digits = Number.isFinite(this.precision) ? this.precision : 5;
    const sample = Number.isFinite(this.lastPrice) ? this.lastPrice : this.count ? this.close[this.count - 1] : 0;
    const sampleText = numberFormat(digits).format(Number.isFinite(sample) ? sample : 0);
    const padRight = clamp(Math.ceil(sampleText.length * 6.6) + 16, 72, 150);
    const padTop = 8;
    const padBottom = 24;
    const plotLeft = padLeft;
    const plotRight = Math.max(plotLeft + 20, this.width - padRight);
    const usableWidth = plotRight - plotLeft;
    const plotHeight = Math.max(20, this.height - padTop - padBottom);
    const separate = this.indicators.filter((item) => item.pane === "separate").slice(0, MAX_PANES);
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
      h: volumeHeight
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
      priceHeight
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
      end: Math.min(total, Math.ceil(offset + count))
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
      if (indicator.pane === "separate") continue;
      for (const plot of indicator.plots) {
        if (plot.type === "histogram") continue;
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
      if (plot.type === "histogram") continue;
      for (let i = 0; i < plot.values.length; i++) {
        const value = plot.values[i];
        if (value == null) continue;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    if (indicator.plots.some((plot) => plot.type === "histogram")) {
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
        toY: (price) => top + (logMax - Math.log(Math.max(price, extent.min * 1e-6))) / (logMax - logMin) * height,
        toPrice: (y) => Math.exp(logMax - (y - top) / height * (logMax - logMin))
      };
    }
    return {
      toY: (price) => top + (extent.max - price) / (extent.max - extent.min) * height,
      toPrice: (y) => extent.max - (y - top) / height * (extent.max - extent.min)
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
      ctx.font = "13px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("No data", this.width / 2, this.height / 2);
      this.geom = null;
      this.onRenderStats?.({ ms: performance.now() - started, bars: 0, indicators: this.indicators.length });
      return;
    }
    const layout = this.layout();
    const { start, end, offset, count } = this.visible();
    if (end <= start) return;
    const extent = this.manualScale ? { min: this.manualScale.min, max: this.manualScale.max } : this.priceExtent(start, end);
    const scale2 = this.axisScale(extent, layout.candleRect.y, layout.candleRect.h);
    const xOf = (index) => layout.plotLeft + layout.usableWidth * ((index - offset + 0.5) / count);
    const barWidth = layout.usableWidth / count;
    let volumeMax = 0;
    for (let i = start; i < end; i++) volumeMax = Math.max(volumeMax, this.volume[i]);
    if (!volumeMax) volumeMax = 1;
    this.geom = {
      layout,
      xOf,
      toY: scale2.toY,
      toPrice: scale2.toPrice,
      extent,
      start,
      end,
      offset,
      count,
      barWidth,
      volumeMax,
      // Computed once per static repaint so the crosshair layer stays cheap.
      paneExtents: layout.separate.map((indicator) => this.paneExtent(indicator))
    };
    if (this.options.showGrid) this.drawGrid(ctx, this.geom);
    this.drawIndicatorShapes(ctx, this.geom, "back");
    if (this.volumeVisible) this.drawVolume(ctx, this.geom);
    this.drawPriceSeries(ctx, this.geom);
    this.drawOverlays(ctx, this.geom);
    this.drawMarkers(ctx, this.geom);
    this.drawIndicatorShapes(ctx, this.geom, "front");
    this.drawSeparatePanes(ctx, this.geom);
    this.drawAxes(ctx, this.geom);
    this.drawLastPrice(ctx, this.geom);
    this.drawDrawings(ctx, this.geom);
    this.onRenderStats?.({
      ms: performance.now() - started,
      bars: end - start,
      indicators: this.indicators.length
    });
  }
  drawGrid(ctx, geom) {
    const { layout, extent, toY, start, end } = geom;
    const step = niceStep(extent.max - extent.min, clamp(layout.candleRect.h / 26, 6, 40));
    const digits = this.precision;
    ctx.font = "11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.options.gridColor;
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
    const lastValue2 = Number.isFinite(this.lastPrice) ? this.lastPrice : this.count ? this.close[this.count - 1] : null;
    const lastY = Number.isFinite(lastValue2) ? toY(lastValue2) : null;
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
    const last2 = layout.separateRect[layout.separateRect.length - 1];
    return last2.y + last2.h;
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
    const columns = [[], []];
    const scale2 = rect.h - 2;
    for (let i = geom.start; i < geom.end; i++) {
      const height = this.volume[i] / geom.volumeMax * scale2;
      columns[this.close[i] >= this.open[i] ? 0 : 1].push(
        geom.xOf(i) - bodyWidth / 2,
        rect.y + rect.h - height,
        Math.max(1, height)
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
    ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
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
    if (type === "line" || type === "area") {
      this.drawCloseLine(ctx, geom, type === "area");
      ctx.restore();
      return;
    }
    const source = type === "heikin" ? this.heikinArrays() : { open: this.open, high: this.high, low: this.low, close: this.close };
    const upBody = this.options.upColor;
    const downBody = this.options.downColor;
    const upBorder = this.options.upBorderColor || upBody;
    const downBorder = this.options.downBorderColor || downBody;
    const upWick = this.options.upWickColor || upBorder;
    const downWick = this.options.downWickColor || downBorder;
    const borderVisible = this.options.borderVisible !== false;
    const wickVisible = this.options.wickVisible !== false;
    if (type === "bars") {
      const tick = Math.max(2, Math.min(5, geom.barWidth * 0.35));
      ctx.lineWidth = 1;
      for (let i = start; i < end; i++) {
        const up = source.close[i] >= source.open[i];
        ctx.strokeStyle = borderVisible ? up ? upBorder : downBorder : wickVisible ? up ? upWick : downWick : up ? upBody : downBody;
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
    const bodyWidth = Math.max(1, Math.round((geom.barWidth * 0.7 - 1) / 2) * 2 + 1);
    const columns = geom.barWidth < 1.5;
    const wicks = { up: [], down: [] };
    const bodies = { up: [], down: [] };
    for (let i = start; i < end; i++) {
      const up = source.close[i] >= source.open[i];
      const side = up ? "up" : "down";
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
    if (wickVisible || columns) {
      for (const side of ["up", "down"]) {
        const list = wicks[side];
        if (!list.length) continue;
        ctx.strokeStyle = columns ? side === "up" ? upBody : downBody : side === "up" ? upWick : downWick;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 3) {
          ctx.moveTo(list[i], list[i + 1]);
          ctx.lineTo(list[i], list[i + 2]);
        }
        ctx.stroke();
      }
    }
    for (const side of ["up", "down"]) {
      const list = bodies[side];
      if (!list.length) continue;
      ctx.fillStyle = type === "hollow" ? this.options.background : side === "up" ? upBody : downBody;
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 4) {
        ctx.rect(list[i], list[i + 1], list[i + 2], list[i + 3]);
      }
      ctx.fill();
    }
    if (borderVisible) {
      for (const side of ["up", "down"]) {
        const list = bodies[side];
        if (!list.length) continue;
        ctx.strokeStyle = side === "up" ? upBorder : downBorder;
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
  drawIndicatorShapes(ctx, geom, phase = "back") {
    const rect = geom.layout.candleRect;
    const overlays = this.indicators.filter((item) => item.pane !== "separate");
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    if (phase === "back") {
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
          ctx.fillStyle = withAlpha(zone.color || "#2962ff", zone.opacity ?? 0.15);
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
          ctx.strokeStyle = line.color || "#787b86";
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
          ctx.textAlign = label.align === "left" ? "left" : label.align === "center" ? "center" : "right";
          ctx.textBaseline = "middle";
          const lines = String(label.text ?? "").split("\n");
          const lineHeight = size + 3;
          const total = lineHeight * lines.length;
          let top = y - total / 2;
          if (label.background) {
            let width = 0;
            for (const row of lines) width = Math.max(width, ctx.measureText(row).width);
            const bx = ctx.textAlign === "left" ? x - 3 : ctx.textAlign === "center" ? x - width / 2 - 4 : x - width - 4;
            ctx.fillStyle = label.background;
            ctx.fillRect(bx, top - 2, width + 8, total + 4);
          }
          ctx.fillStyle = label.color || "#dfe4ee";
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
      if (indicator.pane === "separate") continue;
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
    if (plot.type === "histogram") {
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
    if (plot.type === "area") {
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
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawMarkers(ctx, geom) {
    const rect = geom.layout.candleRect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    ctx.font = "9px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const indicator of this.indicators) {
      if (indicator.pane === "separate") continue;
      for (const marker of indicator.markers || []) {
        if (marker.index < geom.start || marker.index >= geom.end) continue;
        const candle = {
          high: this.high[marker.index],
          low: this.low[marker.index]
        };
        const anchor = marker.price ?? (marker.position === "below" ? candle.low : candle.high);
        const x = geom.xOf(marker.index);
        const y = geom.toY(anchor) + (marker.position === "below" ? 9 : -9);
        const direction = marker.position === "below" ? 1 : -1;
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
      const scale2 = this.axisScale(extent, rect.y, rect.h);
      const zeroY = extent.min <= 0 && extent.max >= 0 ? scale2.toY(0) : rect.y + rect.h;
      const step = niceStep(extent.max - extent.min, clamp(rect.h / 48, 2, 4));
      const digits = clamp(
        Number.isFinite(indicator.precision) ? indicator.precision : 2,
        digitsForStep(step),
        8
      );
      ctx.fillStyle = this.options.gridColor;
      ctx.fillRect(rect.x, rect.y - 3, rect.w, 1);
      ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "right";
      ctx.strokeStyle = this.options.gridColor;
      const first = Math.ceil(extent.min / step) * step;
      for (let value = first; value <= extent.max; value += step) {
        const y = Math.round(scale2.toY(value)) + 0.5;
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
        const y = Math.round(scale2.toY(level.value)) + 0.5;
        ctx.strokeStyle = level.color;
        ctx.setLineDash(level.dash || []);
        ctx.beginPath();
        ctx.moveTo(rect.x, y);
        ctx.lineTo(geom.layout.plotRight, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const plot of indicator.plots) {
        this.drawSeries(ctx, plot, rect, scale2.toY, geom, zeroY);
      }
      ctx.restore();
      let tagOffset = 0;
      for (const plot of indicator.plots) {
        if (plot.type === "histogram") continue;
        for (let i = geom.end - 1; i >= geom.start; i--) {
          const value = plot.values[i];
          if (value == null) continue;
          ctx.fillStyle = plot.color;
          ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
          ctx.textAlign = "left";
          const y = clamp(scale2.toY(value) + tagOffset, rect.y + 8, rect.y + rect.h - 8);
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
    ctx.font = "11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = this.ui.base;
    let lastDay = null;
    for (const index of ticks) {
      const x = geom.xOf(index);
      if (x < layout.plotLeft + 22 || x > layout.plotRight - 22) continue;
      let label;
      if (this.meta.interval === "1wk" || this.meta.interval === "1mo") {
        label = this.formatCached("month", this.times[index]);
      } else if (intraday) {
        const day = this.formatCached("dayKey", this.times[index]);
        label = day !== lastDay ? this.formatCached("day", this.times[index]) : this.formatCached("time", this.times[index]);
        lastDay = day;
      } else {
        label = this.formatCached("day", this.times[index]);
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
    ctx.font = "11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    const boxWidth = Math.min(geom.layout.padRight - 2, Math.max(40, ctx.measureText(text).width + 12));
    ctx.fillStyle = colour;
    ctx.fillRect(geom.layout.plotRight + 1, y - 9, boxWidth, 18);
    ctx.fillStyle = "#0f131a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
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
      this.lastPaneBottom(geom.layout) - geom.layout.padTop
    );
    ctx.clip();
    for (const drawing of this.drawings) {
      this.drawDrawing(ctx, drawing, geom, drawing.id === this.selectedId);
    }
    ctx.restore();
    this.drawDrawingScaleTags(ctx, geom);
  }
  /** Y positions that a position tool will paint a scale tag on. */
  positionTagYs(geom) {
    const ys = [];
    for (const drawing of this.drawings) {
      if (drawing.type !== "longpos" && drawing.type !== "shortpos") continue;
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
      if (drawing.type !== "longpos" && drawing.type !== "shortpos") continue;
      const levels = this.positionLevels(drawing);
      if (!levels) continue;
      const placed = [];
      for (const [value, colour, key] of [
        [levels.entry, this.ui.strong, "entry"],
        [levels.target, this.options.upColor, "target"],
        [levels.stop, this.options.downColor, "stop"]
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
    const colour = selected ? "#ffffff" : COLORS.drawing;
    const x1 = xOf(this.anchorIndex(drawing.p1));
    const y1 = toY(drawing.p1.price);
    const p2 = drawing.p2 || drawing.p1;
    const x2 = xOf(this.anchorIndex(p2));
    const y2 = toY(p2.price);
    ctx.lineWidth = selected ? 2 : 1.4;
    ctx.strokeStyle = colour;
    ctx.fillStyle = "rgba(240, 185, 11, 0.08)";
    if (drawing.type === "hline") {
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(geom.layout.plotLeft, y1);
      ctx.lineTo(geom.layout.plotRight, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      this.axisTag(ctx, geom, y1, this.priceLabel(drawing.p1.price), colour);
      return;
    }
    if (drawing.type === "trendline" || drawing.type === "measure") {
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
      if (drawing.type === "measure") {
        const diff = p2.price - drawing.p1.price;
        const pct = drawing.p1.price ? diff / drawing.p1.price * 100 : 0;
        const bars = Math.round(this.anchorIndex(p2) - this.anchorIndex(drawing.p1));
        const sign = diff >= 0 ? "+" : "";
        const lines = [
          `${sign}${this.priceLabel(diff)} (${sign}${pct.toFixed(2)}%)`,
          `${bars} bars`
        ];
        const boxX = (x1 + x2) / 2;
        const boxY = Math.min(y1, y2) - 34;
        ctx.font = "11px ui-sans-serif, system-ui, -apple-system, sans-serif";
        const width = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 16;
        ctx.fillStyle = "rgba(19, 23, 34, 0.92)";
        ctx.fillRect(boxX - width / 2, boxY - 8, width, 34);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX - width / 2, boxY - 8, width, 34);
        ctx.fillStyle = diff >= 0 ? "#26a69a" : "#ef5350";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(lines[0], boxX, boxY + 2);
        ctx.fillStyle = this.ui.base;
        ctx.fillText(lines[1], boxX, boxY + 17);
      }
      return;
    }
    if (drawing.type === "longpos" || drawing.type === "shortpos") {
      const metrics = this.positionMetrics(drawing);
      if (!metrics) return;
      const { levels, long, qty, rr, pnl, pnlAt, settings, outcome } = metrics;
      const entryY = toY(levels.entry);
      const stopY = toY(levels.stop);
      const targetY = toY(levels.target);
      const span = this.positionBounds(drawing, geom);
      const left2 = clamp(span.left, geom.layout.plotLeft, geom.layout.plotRight);
      const right2 = clamp(span.right, geom.layout.plotLeft, geom.layout.plotRight);
      if (right2 - left2 < 1) return;
      const rewardTop = Math.min(entryY, targetY);
      const rewardBottom = Math.max(entryY, targetY);
      const riskTop = Math.min(entryY, stopY);
      const riskBottom = Math.max(entryY, stopY);
      const up = this.options.upColor;
      const down = this.options.downColor;
      const hitX = outcome ? clamp(geom.xOf(outcome.index), left2, right2) : right2;
      const liveX = Math.max(left2, hitX);
      ctx.save();
      ctx.fillStyle = withAlpha(up, 0.16);
      ctx.fillRect(left2, rewardTop, liveX - left2, Math.max(1, rewardBottom - rewardTop));
      ctx.fillStyle = withAlpha(down, 0.16);
      ctx.fillRect(left2, riskTop, liveX - left2, Math.max(1, riskBottom - riskTop));
      if (outcome && liveX < right2) {
        ctx.fillStyle = "rgba(120, 123, 134, 0.07)";
        ctx.fillRect(liveX, rewardTop, right2 - liveX, Math.max(1, rewardBottom - rewardTop));
        ctx.fillRect(liveX, riskTop, right2 - liveX, Math.max(1, riskBottom - riskTop));
      }
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1;
      const flat = (y, colour2) => {
        ctx.strokeStyle = colour2;
        ctx.beginPath();
        ctx.moveTo(left2, Math.round(y) + 0.5);
        ctx.lineTo(right2, Math.round(y) + 0.5);
        ctx.stroke();
      };
      flat(targetY, up);
      flat(stopY, down);
      ctx.setLineDash([]);
      flat(entryY, this.ui.strong);
      ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const percentOf = (value) => `${((value - levels.entry) / levels.entry * 100).toFixed(2)}%`;
      const money = (value) => numberFormat(2).format(Math.abs(value));
      const available = geom.layout.plotRight - geom.layout.plotLeft - 12;
      for (const [name, value, colour2] of [
        ["Target", levels.target, up],
        ["Stop", levels.stop, down]
      ]) {
        const y = toY(value);
        const gain = pnlAt(value);
        const full = `${name} ${this.priceLabel(value)} (${percentOf(value)}) ${gain >= 0 ? "+" : "-"}${money(gain)}`;
        let text = full;
        if (ctx.measureText(text).width > available) text = `${name} ${this.priceLabel(value)} (${percentOf(value)})`;
        if (ctx.measureText(text).width > available) text = `${name} ${this.priceLabel(value)}`;
        const width = Math.min(available + 4, ctx.measureText(text).width + 10);
        const tagX = Math.max(geom.layout.plotLeft + 2, right2 - width);
        ctx.fillStyle = "rgba(19, 23, 34, 0.9)";
        ctx.fillRect(tagX, y - 8, width, 16);
        ctx.fillStyle = colour2;
        ctx.fillText(text, tagX + 5, y);
      }
      const qtyDigits = clamp(Math.round(Number(settings.qtyPrecision) || 0), 0, 6);
      const qtyText = numberFormat(qtyDigits).format(qty);
      const caption = `${long ? "Long" : "Short"} \xB7 Qty ${qtyText} \xB7 1:${rr.toFixed(2)}`;
      const settled = outcome ? pnlAt(outcome.price) : null;
      const live = outcome ? outcome.hit === "target" ? up : down : pnl >= 0 ? up : down;
      const liveText = outcome ? `${outcome.hit === "target" ? "TP" : "SL"} hit \xB7 ${settled >= 0 ? "+" : "-"}${money(settled)} (${percentOf(outcome.price)})` : `${pnl >= 0 ? "+" : "-"}${money(pnl)} (${percentOf(Number.isFinite(this.lastPrice) ? this.lastPrice : levels.entry)})`;
      ctx.textAlign = "left";
      const boxTop = Math.min(rewardTop, riskTop);
      const boxBottom = Math.max(rewardBottom, riskBottom);
      const captionY = boxTop + 18;
      const plotWidth = geom.layout.plotRight - geom.layout.plotLeft - 6;
      for (const [text, colour2, dy] of [
        [caption, this.ui.strong, 0],
        [liveText, live, 15]
      ]) {
        let shown = text;
        if (ctx.measureText(shown).width > plotWidth) {
          shown = shown.split(" \xB7 ")[0];
        }
        const width = Math.min(plotWidth, ctx.measureText(shown).width + 12);
        const tagX = clamp(left2, geom.layout.plotLeft + 2, geom.layout.plotRight - width - 2);
        ctx.fillStyle = "rgba(19, 23, 34, 0.88)";
        ctx.fillRect(tagX, captionY + dy - 9, width, 15);
        ctx.fillStyle = colour2;
        ctx.fillText(shown, tagX + 6, captionY + dy);
      }
      if (outcome) {
        const hitY = toY(outcome.price);
        const colour2 = outcome.hit === "target" ? up : down;
        ctx.strokeStyle = colour2;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(Math.round(hitX) + 0.5, boxTop);
        ctx.lineTo(Math.round(hitX) + 0.5, boxBottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hitX, hitY, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = colour2;
        ctx.fill();
        const badge = outcome.hit === "target" ? "TP" : "SL";
        ctx.font = "9px ui-sans-serif, system-ui, -apple-system, sans-serif";
        const badgeWidth = ctx.measureText(badge).width + 8;
        const badgeX = clamp(hitX + 6, geom.layout.plotLeft + 2, geom.layout.plotRight - badgeWidth - 2);
        ctx.fillStyle = "rgba(19, 23, 34, 0.92)";
        ctx.fillRect(badgeX, hitY - 7, badgeWidth, 14);
        ctx.font = "9px ui-sans-serif, system-ui, -apple-system, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = colour2;
        ctx.fillText(badge, badgeX + 4, hitY);
        ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
        ctx.fillStyle = this.ui.strong;
      }
      if (selected) {
        const gripTop = boxTop + 24;
        const gripBottom = Math.max(gripTop + 14, boxBottom - 10);
        ctx.fillStyle = "rgba(223, 228, 238, 0.3)";
        ctx.fillRect(left2 - 1.5, gripTop, 4, gripBottom - gripTop);
        ctx.fillRect(right2 - 2.5, gripTop, 4, gripBottom - gripTop);
        ctx.fillStyle = this.ui.strong;
        for (const value of right2 - left2 < 130 ? [] : [levels.target, levels.entry, levels.stop]) {
          const y = toY(value);
          if (y < boxTop - 1 || y > boxBottom + 1) continue;
          ctx.beginPath();
          ctx.arc(left2 + 11, y, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }
    if (drawing.type === "frvp") {
      const profile = this.volumeProfile(drawing);
      if (!profile) return;
      const left2 = Math.min(x1, x2);
      const right2 = Math.max(x1, x2);
      const width = Math.max(24, right2 - left2);
      const rect = geom.layout.candleRect;
      ctx.save();
      ctx.fillStyle = "rgba(41, 98, 255, 0.07)";
      ctx.fillRect(left2, rect.y, width, rect.h);
      const binHeight = Math.max(1, rect.h / profile.bins);
      for (let b = 0; b < profile.bins; b++) {
        const total = profile.totals[b];
        if (!total) continue;
        const y = toY(profile.min + (b + 1) * profile.step);
        const barWidth = total / profile.peak * width * 0.92;
        ctx.fillStyle = b === profile.poc ? "rgba(240, 185, 11, 0.8)" : "rgba(76, 154, 255, 0.42)";
        ctx.fillRect(right2 - barWidth, y, barWidth, Math.max(1, binHeight - 0.6));
      }
      ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const showLevels = (drawing.settings || {}).showLevels !== false;
      for (const [label, value, tone] of showLevels ? [
        ["VAH", profile.vah, "#8b93a7"],
        ["VAL", profile.val, "#8b93a7"],
        ["POC", profile.pocPrice, "#f0b90b"]
      ] : []) {
        const y = toY(value);
        ctx.strokeStyle = tone;
        ctx.setLineDash(label === "POC" ? [] : [3, 3]);
        ctx.lineWidth = label === "POC" ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(left2, Math.round(y) + 0.5);
        ctx.lineTo(right2, Math.round(y) + 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
        const text = `${label} ${this.priceLabel(value)}`;
        const textWidth = Math.min(
          geom.layout.plotRight - geom.layout.plotLeft - 6,
          ctx.measureText(text).width + 8
        );
        const tagX = Math.max(
          geom.layout.plotLeft + 2,
          Math.min(left2, geom.layout.plotRight - textWidth)
        );
        ctx.fillStyle = "rgba(19, 23, 34, 0.88)";
        ctx.fillRect(tagX, y - 8, textWidth, 16);
        ctx.fillStyle = tone;
        ctx.fillText(text, tagX + textWidth - 4, y);
      }
      if (selected) {
        ctx.fillStyle = "rgba(223, 228, 238, 0.3)";
        ctx.fillRect(left2 - 1.5, rect.y, 4, rect.h);
        ctx.fillRect(right2 - 2.5, rect.y, 4, rect.h);
      }
      ctx.restore();
      return;
    }
    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);
    if (drawing.type === "rect") {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.strokeRect(left, top, right - left, bottom - top);
      return;
    }
    if (drawing.type === "fib") {
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.strokeRect(left, top, right - left, bottom - top);
      ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const ratio of FIB_LEVELS) {
        const price = drawing.p1.price + (p2.price - drawing.p1.price) * ratio;
        const y = toY(price);
        ctx.strokeStyle = ratio === 0 || ratio === 1 ? colour : "rgba(240, 185, 11, 0.6)";
        ctx.lineWidth = 1;
        ctx.setLineDash(ratio === 0 || ratio === 1 ? [] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(`${ratio.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}  ${this.priceLabel(price)}`, right - 4, y - 7);
      }
    }
  }
  /** Volume-at-price histogram for a Fixed Range Volume Profile drawing. */
  volumeProfile(drawing) {
    if (!this.count) return null;
    const other = drawing.p2 || drawing.p1;
    const start = this.anchorIndex(drawing.p1);
    const finish = this.anchorIndex(other);
    const first = Math.round(Math.min(start, finish));
    const last2 = Math.round(Math.max(start, finish));
    const from = clamp(first, 0, this.count - 1);
    const to = clamp(last2, 0, this.count - 1);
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
      poc,
      pocPrice: min + (poc + 0.5) * step,
      vah: min + (high + 1) * step,
      val: min + low * step
    };
    this.profileCache.set(drawing, { key, profile });
    return profile;
  }
  axisTag(ctx, geom, y, text, colour) {
    ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
    const width = Math.min(geom.layout.padRight - 2, Math.max(42, ctx.measureText(text).width + 12));
    ctx.fillStyle = colour;
    ctx.fillRect(geom.layout.plotRight + 1, y - 9, width, 18);
    ctx.fillStyle = "#131722";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, geom.layout.plotRight + 1 + width / 2, y);
  }
  pointFromPixel(x, y) {
    const geom = this.geom;
    if (!geom) return null;
    const index = geom.offset + (x - geom.layout.plotLeft) / geom.layout.usableWidth * geom.count - 0.5;
    const clamped = clamp(index, -20, this.count + 20);
    return {
      index: clamped,
      // The timestamp is the durable anchor: `index` is only a cache of it for
      // the data set that is currently loaded.
      time: this.timeAt(clamped),
      price: geom.toPrice(y)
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
    this.barStepCache = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 6e4;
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
    const last2 = this.times[this.count - 1];
    if (time < first) return (time - first) / step;
    if (time > last2) return this.count - 1 + (time - last2) / step;
    let lo = 0;
    let hi = this.count - 1;
    let index = 0;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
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
        if (!point || typeof point !== "object") continue;
        if (Number.isFinite(point.time)) {
          const index = this.indexForTime(point.time);
          if (index !== null) point.index = index;
        } else if (Number.isFinite(point.index) && point.index >= 0 && point.index < this.count) {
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
          price: levels.stop
        };
      } else if (!Number.isFinite(drawing.p2.time)) {
        drawing.p2.time = this.timeAt(
          Number.isFinite(drawing.p2.index) ? drawing.p2.index : drawing.p1.index + POSITION_BARS
        );
      }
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
      if (drawing.type === "hline") {
        if (Math.abs(y - y1) <= 5) return drawing;
      } else if (drawing.type === "trendline" || drawing.type === "measure") {
        if (distanceToSegment(x, y, x1, y1, x2, y2) <= 6) return drawing;
      } else if (drawing.type === "frvp") {
        const first = Math.min(x1, x2) - 4;
        const last2 = Math.max(x1, x2) + 4;
        const rect = geom.layout.candleRect;
        if (x >= first && x <= last2 && y >= rect.y && y <= rect.y + rect.h) return drawing;
      } else if (drawing.type === "longpos" || drawing.type === "shortpos") {
        const levels = this.positionLevels(drawing);
        const top = levels ? Math.min(geom.toY(levels.target), geom.toY(levels.stop)) : Math.min(y1, y2);
        const bottom = levels ? Math.max(geom.toY(levels.target), geom.toY(levels.stop)) : Math.max(y1, y2);
        const span = this.positionBounds(drawing, geom);
        if (x >= span.left - 9 && x <= span.right + 9 && y >= top - 4 && y <= bottom + 4) return drawing;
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
    const visible = geom && Math.abs(geom.xOf(point.index) - geom.xOf(drawing.p1.index)) > 3 ? true : Math.abs((point.price - drawing.p1.price) / (drawing.p1.price || 1)) > 1e-6;
    const position = drawing.type === "longpos" || drawing.type === "shortpos";
    if (!visible && !position) {
      this.invalidateOverlay();
      return;
    }
    if (position) {
      const long = drawing.type === "longpos";
      const entry = drawing.p1.price;
      const dragged = long ? entry - point.price : point.price - entry;
      const span = geom ? geom.extent.max - geom.extent.min : 0;
      const risk = dragged > span * 0.015 ? dragged : Math.max(span * 0.08, Math.abs(entry) * 1e-5);
      const stop = long ? entry - risk : entry + risk;
      drawing.levels = { entry, stop, target: long ? entry + risk * 2 : entry - risk * 2 };
      const start = this.anchorIndex(drawing.p1);
      const viewEnd = geom ? geom.offset + geom.count - 1 : start + POSITION_BARS;
      const end = clamp(Math.min(start + POSITION_BARS, viewEnd - 1), start + 2, start + POSITION_BARS);
      drawing.p2 = { index: end, time: this.timeAt(end), price: stop };
      drawing.settings = { ...POSITION_DEFAULTS, ...drawing.settings || {} };
    }
    this.drawings.push(drawing);
    this.selectedId = drawing.id;
    this.emitDrawings();
    this.setTool("cursor");
    this.invalidate();
  }
  newDrawing(type, point) {
    return {
      id: `drawing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      p1: point,
      p2: { ...point }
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
    const long = drawing.type === "longpos";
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
      right: Math.max(right, left + 8)
    };
  }
  positionSettings(drawing) {
    return { ...POSITION_DEFAULTS, ...drawing?.settings || {} };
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
    const long = drawing.type === "longpos";
    const key = `${from}|${to}|${this.count}|${levels.entry}|${levels.stop}|${levels.target}|${this.high[to]}|${this.low[to]}`;
    const cached = this.outcomeCache.get(drawing);
    if (cached && cached.key === key) return cached.outcome;
    let outcome = null;
    for (let i = from; i <= to; i++) {
      if (long) {
        if (this.low[i] <= levels.stop) {
          outcome = { hit: "stop", index: i, price: levels.stop };
          break;
        }
        if (this.high[i] >= levels.target) {
          outcome = { hit: "target", index: i, price: levels.target };
          break;
        }
      } else {
        if (this.high[i] >= levels.stop) {
          outcome = { hit: "stop", index: i, price: levels.stop };
          break;
        }
        if (this.low[i] <= levels.target) {
          outcome = { hit: "target", index: i, price: levels.target };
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
    const long = drawing.type === "longpos";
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
  getDrawing(id) {
    return this.drawings.find((item) => item.id === id) || null;
  }
  /** Patch a drawing's levels and/or settings from the settings dialog. */
  updateDrawing(id, patch = {}) {
    const drawing = this.getDrawing(id);
    if (!drawing) return;
    const long = drawing.type === "longpos";
    if (patch.settings) drawing.settings = { ...drawing.settings || {}, ...patch.settings };
    if (patch.levels) {
      const current = this.positionLevels(drawing) || { entry: 0, stop: 0, target: 0 };
      const next = { ...current };
      for (const key of ["entry", "stop", "target"]) {
        const value = Number(patch.levels[key]);
        if (Number.isFinite(value)) next[key] = value;
      }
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
        ...drawing.p2 || drawing.p1,
        price: next.stop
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
    if (drawing.type === "frvp") {
      const other = drawing.p2 || drawing.p1;
      const start = this.anchorIndex(drawing.p1);
      const finish = this.anchorIndex(other);
      const left = geom.xOf(Math.min(start, finish));
      const right = geom.xOf(Math.max(start, finish));
      if (point.x < left - 9 || point.x > right + 9) return null;
      return {
        drawingId: drawing.id,
        handle: point.x <= left + 7 ? "left" : point.x >= right - 7 ? "right" : "body",
        originX: point.x,
        originY: point.y,
        originIndex: Math.min(start, finish),
        originEnd: Math.max(start, finish),
        origin: null,
        moved: false
      };
    }
    if (drawing.type !== "longpos" && drawing.type !== "shortpos") return null;
    const levels = this.positionLevels(drawing);
    if (!levels) return null;
    const span = this.positionBounds(drawing, geom);
    if (point.x < span.left - 9 || point.x > span.right + 9) return null;
    const near = (value) => Math.abs(geom.toY(value) - point.y) <= 7;
    const handle = point.x <= span.left + 7 ? "left" : point.x >= span.right - 7 ? "right" : near(levels.target) ? "target" : near(levels.stop) ? "stop" : near(levels.entry) ? "entry" : "body";
    return {
      drawingId: drawing.id,
      handle,
      originX: point.x,
      originY: point.y,
      originIndex: this.anchorIndex(drawing.p1),
      originEnd: span.endIndex,
      origin: { ...levels },
      moved: false
    };
  }
  dragDrawing(point, geom) {
    const drag = this.dragging;
    const drawing = this.getDrawing(drag.drawingId);
    if (!drawing) {
      this.dragging = null;
      return;
    }
    if (drawing.type === "frvp") {
      const dx2 = point.x - drag.originX;
      if (Math.abs(dx2) > 2) drag.moved = true;
      const bars2 = dx2 / Math.max(1e-4, geom.barWidth);
      const minBars2 = 2;
      let start = drag.originIndex;
      let end2 = drag.originEnd;
      if (drag.handle === "body") {
        start += bars2;
        end2 += bars2;
      } else if (drag.handle === "left") {
        start = Math.min(start + bars2, end2 - minBars2);
      } else if (drag.handle === "right") {
        end2 = Math.max(end2 + bars2, start + minBars2);
      }
      start = clamp(start, 0, this.count - 1);
      end2 = clamp(end2, start + minBars2, this.count - 1);
      drawing.p1 = { ...drawing.p1, index: start, time: this.timeAt(start) };
      drawing.p2 = { ...drawing.p2 || drawing.p1, index: end2, time: this.timeAt(end2) };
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
    const resizesTime = drag.handle === "left" || drag.handle === "right";
    if (!resizesTime) {
      const shift = geom.toPrice(point.y) - geom.toPrice(drag.originY);
      if (drag.handle === "body") {
        next.entry += shift;
        next.target += shift;
        next.stop += shift;
      } else {
        next[drag.handle] += shift;
      }
    }
    if (drawing.type === "longpos") {
      next.stop = Math.min(next.stop, next.entry - Math.abs(next.entry) * 1e-6);
      next.target = Math.max(next.target, next.entry + Math.abs(next.entry) * 1e-6);
    } else {
      next.stop = Math.max(next.stop, next.entry + Math.abs(next.entry) * 1e-6);
      next.target = Math.min(next.target, next.entry - Math.abs(next.entry) * 1e-6);
    }
    const minBars = 1;
    const bars = dx / Math.max(1e-4, geom.barWidth);
    let startIndex = drag.originIndex ?? this.anchorIndex(drawing.p1);
    let endIndex = drag.originEnd ?? startIndex + POSITION_BARS;
    if (drag.handle === "body") {
      startIndex += bars;
      endIndex += bars;
    } else if (drag.handle === "left") {
      startIndex = Math.min(startIndex + bars, endIndex - minBars);
    } else if (drag.handle === "right") {
      endIndex = Math.max(endIndex + bars, startIndex + minBars);
    }
    const index = clamp(startIndex, -20, this.count + 60);
    const end = clamp(endIndex, index + minBars, this.count + 120);
    drawing.levels = next;
    drawing.p1 = { ...drawing.p1, index, time: this.timeAt(index), price: next.entry };
    drawing.p2 = { ...drawing.p2 || drawing.p1, index: end, time: this.timeAt(end), price: next.stop };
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
    const index = this.mouse.inside && this.mouse.y < geom.layout.candleRect.y + geom.layout.candleRect.h ? this.hoverIndex(geom) : geom.end - 1;
    if (index < 0) return;
    const previous = index > 0 ? this.close[index - 1] : this.close[index];
    const change2 = this.close[index] - previous;
    const percent = previous ? change2 / previous * 100 : 0;
    const colour = change2 >= 0 ? this.options.upColor : this.options.downColor;
    ctx.font = "11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const rowStart = geom.layout.plotLeft + 8;
    const limit = geom.layout.plotRight - 6;
    let x = rowStart;
    let y = geom.layout.candleRect.y + 14;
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
    const narrow = geom.layout.usableWidth < 520;
    put(`${this.meta.symbol || ""} \xB7 ${this.meta.intervalLabel || this.meta.interval || ""}`, this.ui.strong, 6);
    if (!narrow && this.meta.exchange) {
      put(`\xB7 ${this.meta.exchange}`, this.ui.muted, 10);
    }
    const dateLabel = this.meta.interval === "1d" || this.meta.interval === "1wk" || this.meta.interval === "1mo" ? this.formatCached("dayYear", this.times[index]) : this.formatCached("full", this.times[index]);
    if (!narrow) put(dateLabel, this.ui.base, 12);
    put(`O ${this.priceLabel(this.open[index])}`, this.ui.strong);
    put(`H ${this.priceLabel(this.high[index])}`, this.ui.strong);
    put(`L ${this.priceLabel(this.low[index])}`, this.ui.strong);
    put(`C ${this.priceLabel(this.close[index])}`, colour);
    const sign = change2 >= 0 ? "+" : "";
    put(`${sign}${this.priceLabel(change2)} (${sign}${percent.toFixed(2)}%)`, colour, 12);
    let legendY = y + 16;
    const hits = [];
    const hovered = this.legendHitAt(this.mouse.x, this.mouse.y);
    for (const indicator of this.indicators) {
      if (indicator.pane === "separate") continue;
      const rowStart2 = geom.layout.plotLeft + 8;
      let lx = rowStart2;
      if (indicator.name) {
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(indicator.name, lx, legendY);
        lx += ctx.measureText(indicator.name).width + 10;
      }
      for (const plot of indicator.plots) {
        if (plot.type === "histogram") continue;
        const value = plot.values[index];
        const text = value == null ? "\u2014" : this.priceLabel(value);
        ctx.fillStyle = plot.color;
        ctx.fillText(plot.title, lx, legendY);
        lx += ctx.measureText(plot.title).width + 5;
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(text, lx, legendY);
        lx += ctx.measureText(text).width + 12;
      }
      if (indicator.id) {
        hits.push({ id: indicator.id, x: rowStart2 - 4, y: legendY - 8, w: Math.max(48, lx - rowStart2), h: 15 });
        if (hovered && hovered.id === indicator.id) {
          ctx.strokeStyle = "#2962ff";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rowStart2, Math.round(legendY) + 5.5);
          ctx.lineTo(Math.max(rowStart2 + 12, lx - 6), Math.round(legendY) + 5.5);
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
      const rowStart2 = lx;
      if (indicator.name) {
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(indicator.name, lx, ly);
        lx += ctx.measureText(indicator.name).width + 10;
      }
      for (const plot of indicator.plots) {
        const value = plot.values[index];
        const text = value == null ? "\u2014" : this.priceLabel(value, digits);
        ctx.fillStyle = plot.color;
        ctx.fillText(plot.title, lx, ly);
        lx += ctx.measureText(plot.title).width + 5;
        ctx.fillStyle = this.ui.strong;
        ctx.fillText(text, lx, ly);
        lx += ctx.measureText(text).width + 12;
      }
      if (indicator.id) {
        hits.push({ id: indicator.id, x: rowStart2 - 4, y: ly - 8, w: Math.max(48, lx - rowStart2), h: 15 });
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
    const timeText = this.isIntraday() || this.meta.interval === "1d" ? this.formatCached("full", this.times[index]) : this.formatCached("dayYear", this.times[index]);
    ctx.font = "10px ui-sans-serif, system-ui, -apple-system, sans-serif";
    const timeWidth = ctx.measureText(timeText).width + 14;
    const badgeX = clamp(snapX - timeWidth / 2, layout.plotLeft, layout.plotRight - timeWidth);
    ctx.fillStyle = COLORS.badge;
    ctx.fillRect(badgeX, this.height - layout.padBottom + 1, timeWidth, layout.padBottom - 2);
    ctx.fillStyle = this.ui.strong;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(timeText, badgeX + timeWidth / 2, this.height - layout.padBottom / 2);
    let valueText = "";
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
        const scale2 = this.axisScale(extent, rect.y, rect.h);
        const digits = Number.isFinite(indicator.precision) ? indicator.precision : 2;
        valueText = this.priceLabel(scale2.toPrice(y), digits);
        break;
      }
    }
    if (valueText) {
      const width = Math.min(layout.padRight - 2, Math.max(44, ctx.measureText(valueText).width + 12));
      ctx.fillStyle = COLORS.badge;
      ctx.fillRect(layout.plotRight + 1, y - 9, width, 18);
      ctx.fillStyle = this.ui.strong;
      ctx.textAlign = "center";
      ctx.fillText(valueText, layout.plotRight + 1 + width / 2, y);
    }
    ctx.restore();
  }
  drawDrawingPreview(ctx, geom) {
    const preview = { ...this.pendingDrawing, id: "preview" };
    ctx.save();
    ctx.globalAlpha = 0.9;
    this.drawDrawing(ctx, preview, geom, false);
    ctx.restore();
  }
  /* ------------------------------------------------------------- events */
  bindEvents() {
    this.canvas.addEventListener("pointerdown", (event) => this.onPointerDown(event));
    window.addEventListener("pointermove", (event) => this.onPointerMove(event));
    window.addEventListener("pointerup", (event) => this.onPointerUp(event));
    window.addEventListener("pointercancel", (event) => this.onPointerUp(event));
    this.canvas.addEventListener("wheel", (event) => this.onWheel(event), { passive: false });
    this.canvas.addEventListener("dblclick", (event) => {
      const geom = this.geom;
      const point = this.mousePoint(event);
      if (geom && point.x > geom.layout.plotRight && point.y >= geom.layout.candleRect.y && point.y <= geom.layout.candleRect.y + geom.layout.candleRect.h) {
        this.resetPriceScale();
        return;
      }
      this.resetView();
    });
    this.canvas.addEventListener("pointerleave", () => {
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
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const geom = this.geom;
    if (!geom) return;
    const point = this.mousePoint(event);
    this.stopMomentum();
    if (event.pointerType === "touch") {
      event.preventDefault();
      this.pointers.set(event.pointerId, point);
      if (this.pointers.size === 2) {
        this.beginPinch();
        return;
      }
      if (this.pointers.size > 2) return;
    } else {
      try {
        this.canvas.setPointerCapture?.(event.pointerId);
      } catch {
      }
    }
    const { layout } = geom;
    if (point.x > layout.plotRight) {
      if (point.y >= layout.candleRect.y && point.y <= layout.candleRect.y + layout.candleRect.h) {
        const extent = this.manualScale || geom.extent;
        this.axisDrag = {
          pointerId: event.pointerId,
          startY: point.y,
          top: layout.candleRect.y,
          startMin: extent.min,
          startMax: extent.max,
          anchor: geom.toPrice(point.y)
        };
        this.canvas.style.cursor = "ns-resize";
      }
      return;
    }
    if (point.y > this.lastPaneBottom(layout)) {
      if (point.x < layout.plotLeft) return;
      const { offset, count } = this.visible();
      const ratio = clamp((point.x - layout.plotLeft) / Math.max(1, layout.usableWidth), 0, 1);
      this.timeDrag = {
        pointerId: event.pointerId,
        startX: point.x,
        startCount: count,
        anchor: offset + ratio * count
      };
      this.canvas.style.cursor = "ew-resize";
      return;
    }
    if (point.x < layout.plotLeft) return;
    if (point.y < layout.padTop) return;
    if (this.tool === "eraser") {
      const hit2 = this.hitTestDrawing(point.x, point.y);
      if (hit2) {
        this.drawings = this.drawings.filter((item) => item.id !== hit2.id);
        this.emitDrawings();
        this.invalidate();
      }
      return;
    }
    if (DRAW_TOOLS.has(this.tool) && this.tool !== "eraser") {
      const dataPoint = this.pointFromPixel(point.x, point.y);
      if (!dataPoint) return;
      if (this.tool === "hline") {
        const drawing = this.newDrawing("hline", dataPoint);
        drawing.p2 = null;
        this.drawings.push(drawing);
        this.emitDrawings();
        this.setTool("cursor");
        this.invalidate();
        return;
      }
      this.pendingDrawing = this.newDrawing(this.tool, dataPoint);
      this.invalidateOverlay();
      return;
    }
    const legend = this.legendHitAt(point.x, point.y);
    if (legend) {
      this.onLegendClick?.(legend.id);
      return;
    }
    const hit = this.hitTestDrawing(point.x, point.y);
    this.selectedId = hit ? hit.id : null;
    if (hit) {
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
    const scale2 = this.manualScale || geom.extent;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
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
      startMin: scale2.min,
      startMax: scale2.max,
      count: this.view.count,
      axisHeight: Math.max(1, geom.layout.candleRect.h),
      plotsWidth: Math.max(1, geom.layout.usableWidth)
    };
    this.canvas.style.cursor = "grabbing";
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
        this.view.offset - momentum.vx * 16 / width * count,
        count
      );
      const scale2 = this.manualScale || (geom ? geom.extent : null);
      const dy = momentum.vy * 16;
      if (scale2 && Math.abs(dy) > 0.2) {
        const shift = dy / height * (scale2.max - scale2.min);
        this.manualScale = { min: scale2.min + shift, max: scale2.max + shift };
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
    if (event.pointerType === "touch") {
      if (this.pointers.has(event.pointerId)) this.pointers.set(event.pointerId, point);
      if (this.pinch) {
        event.preventDefault();
        this.updatePinch();
        return;
      }
    }
    this.mouse.x = point.x;
    this.mouse.y = point.y;
    this.mouse.inside = point.x >= 0 && point.y >= 0 && point.x <= this.width && point.y <= this.height;
    const geom = this.geom;
    if (this.axisDrag && geom) {
      const drag = this.axisDrag;
      const dy = point.y - drag.startY;
      const range = drag.startMax - drag.startMin;
      const ratio = clamp((drag.startY - drag.top) / Math.max(1, geom.layout.candleRect.h), 0, 1);
      const factor = Math.exp(clamp(dy, -800, 800) * 4e-3);
      const nextRange = Math.max(range * factor, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: drag.anchor - (1 - ratio) * nextRange,
        max: drag.anchor + ratio * nextRange
      };
      this.invalidate();
      return;
    }
    if (this.timeDrag && geom) {
      const drag = this.timeDrag;
      const dx = point.x - drag.startX;
      const factor = Math.exp(clamp(dx, -800, 800) * 4e-3);
      const nextCount = clamp(drag.startCount / factor, MIN_BARS, Math.max(MIN_BARS, this.count));
      const ratio = clamp(
        (drag.startX - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth),
        0,
        1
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
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const dt = Math.max(1, now - pan.lastT);
      pan.vx = pan.vx * 0.65 + (point.x - pan.lastX) / dt * 0.35;
      pan.vy = pan.vy * 0.65 + (point.y - pan.lastY) / dt * 0.35;
      pan.lastX = point.x;
      pan.lastY = point.y;
      pan.lastT = now;
      const bars = dx / pan.plotsWidth * pan.count;
      this.view.offset = this.clampOffset(pan.startOffset - bars, pan.count);
      if (Math.abs(dy) >= 1) {
        const range = pan.startMax - pan.startMin;
        const shift = dy / pan.axisHeight * range;
        this.manualScale = {
          min: pan.startMin + shift,
          max: pan.startMax + shift
        };
      }
      this.invalidate();
      return;
    }
    if (geom) {
      const overAxis = point.x > geom.layout.plotRight && point.y >= geom.layout.candleRect.y && point.y <= geom.layout.candleRect.y + geom.layout.candleRect.h;
      const overTimeAxis = point.x >= geom.layout.plotLeft && point.y > this.lastPaneBottom(geom.layout);
      const grabbable = this.tool === "cursor" && !overAxis && !overTimeAxis && this.hitTestDrawing(point.x, point.y);
      this.canvas.style.cursor = this.legendHitAt(point.x, point.y) ? "pointer" : overAxis ? "ns-resize" : overTimeAxis ? "ew-resize" : grabbable ? "move" : this.tool === "cursor" ? "crosshair" : "copy";
    }
    this.invalidateOverlay();
  }
  onPointerUp(event) {
    if (event.pointerType === "touch") {
      this.pointers.delete(event.pointerId);
      if (this.pinch) {
        this.pinch = null;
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
    }
    if (this.axisDrag) {
      this.axisDrag = null;
      this.canvas.style.cursor = this.tool === "cursor" ? "crosshair" : "copy";
      return;
    }
    if (this.timeDrag) {
      this.timeDrag = null;
      this.canvas.style.cursor = this.tool === "cursor" ? "crosshair" : "copy";
      return;
    }
    if (this.pendingDrawing) {
      this.finalizeDrawing();
      return;
    }
    if (this.dragging) {
      const drag = this.dragging;
      this.dragging = null;
      if (drag.moved) this.emitDrawings();
      else this.onDrawingClick?.(drag.drawingId);
      this.invalidate();
      return;
    }
    if (this.panning) {
      this.startMomentum();
      this.panning = null;
      this.canvas.style.cursor = this.tool === "cursor" ? "crosshair" : "copy";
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
    const scale2 = this.manualScale || (geom ? geom.extent : null);
    const ratio = geom ? clamp((centre.x - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth), 0, 1) : 0.5;
    const priceRatio = geom ? clamp((centre.y - geom.layout.candleRect.y) / Math.max(1, geom.layout.candleRect.h), 0, 1) : 0.5;
    this.pinch = {
      startDx: Math.max(1, Math.abs(a.x - b.x)),
      startDy: Math.max(1, Math.abs(a.y - b.y)),
      startCount: count,
      // The bar and the price under the pinch centre stay under the fingers
      // while they spread, shrink or slide, which is what makes the gesture
      // feel like TradingView instead of a jumpy zoom.
      anchor: offset + ratio * count,
      ratio,
      startScale: scale2 ? { min: scale2.min, max: scale2.max } : null,
      priceRatio,
      priceAnchor: scale2 ? scale2.max - priceRatio * (scale2.max - scale2.min) : null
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
    const ratio = geom ? clamp((centre.x - geom.layout.plotLeft) / Math.max(1, geom.layout.usableWidth), 0, 1) : pinch.ratio;
    if (total) {
      const nextCount = clamp(pinch.startCount * (pinch.startDx / dx), MIN_BARS, total);
      this.view.count = nextCount;
      this.view.offset = this.clampOffset(pinch.anchor - ratio * nextCount, nextCount);
    }
    if (pinch.startScale && Number.isFinite(pinch.priceAnchor) && geom) {
      const range = pinch.startScale.max - pinch.startScale.min;
      const nextRange = Math.max(range * (pinch.startDy / dy), Math.abs(range) * 1e-4, 1e-9);
      const priceRatio = clamp(
        (centre.y - geom.layout.candleRect.y) / Math.max(1, geom.layout.candleRect.h),
        0,
        1
      );
      this.manualScale = {
        min: pinch.priceAnchor - (1 - priceRatio) * nextRange,
        max: pinch.priceAnchor + priceRatio * nextRange
      };
    }
    this.invalidate();
  }
  onWheel(event) {
    const geom = this.geom;
    if (!geom) return;
    const point = this.mousePoint(event);
    const { layout } = geom;
    if (event.shiftKey && point.x >= layout.plotLeft && point.x <= layout.plotRight && point.y >= layout.candleRect.y && point.y <= layout.candleRect.y + layout.candleRect.h) {
      event.preventDefault();
      const extent = this.manualScale || geom.extent;
      const range = extent.max - extent.min;
      const ratio2 = clamp((point.y - layout.candleRect.y) / Math.max(1, layout.candleRect.h), 0, 1);
      const anchor2 = extent.max - ratio2 * range;
      const delta2 = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY || event.deltaX;
      const factor2 = Math.exp(delta2 * 16e-4);
      const newRange = Math.max(range * factor2, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: anchor2 - (1 - ratio2) * newRange,
        max: anchor2 + ratio2 * newRange
      };
      this.invalidate();
      return;
    }
    if (point.x > layout.plotRight) {
      if (point.y < layout.candleRect.y || point.y > layout.candleRect.y + layout.candleRect.h) {
        return;
      }
      event.preventDefault();
      const extent = this.manualScale || geom.extent;
      const range = extent.max - extent.min;
      const centre = (extent.min + extent.max) / 2;
      const delta2 = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const factor2 = Math.exp(delta2 * 16e-4);
      const newRange = Math.max(range * factor2, Math.abs(range) * 1e-4, 1e-9);
      this.manualScale = {
        min: centre - newRange / 2,
        max: centre + newRange / 2
      };
      this.invalidate();
      return;
    }
    if (point.x < layout.plotLeft) return;
    event.preventDefault();
    const total = this.count;
    const { offset, count } = this.visible();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const factor = Math.exp(delta * 16e-4);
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
    return this.canvas.toDataURL("image/png");
  }
};

// src/ta.ts
var ta_exports = {};
__export(ta_exports, {
  add: () => add,
  adx: () => adx,
  atr: () => atr,
  bbands: () => bbands,
  change: () => change,
  crossover: () => crossover,
  crossunder: () => crossunder,
  donchian: () => donchian,
  ema: () => ema,
  highest: () => highest,
  last: () => last,
  lowest: () => lowest,
  macd: () => macd,
  multiply: () => multiply,
  obv: () => obv,
  rma: () => rma,
  roc: () => roc,
  rsi: () => rsi,
  scale: () => scale,
  sma: () => sma,
  stdev: () => stdev,
  stochastic: () => stochastic,
  subtract: () => subtract,
  supertrend: () => supertrend,
  trueRange: () => trueRange,
  vwap: () => vwap,
  wma: () => wma
});
function sma(source, length) {
  const out = new Array(source.length).fill(null);
  const window2 = [];
  let sum = 0;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window2.length = 0;
      sum = 0;
      continue;
    }
    window2.push(value);
    sum += value;
    if (window2.length > length) sum -= window2.shift();
    if (window2.length === length) out[i] = sum / length;
  }
  return out;
}
function ema(source, length) {
  const out = new Array(source.length).fill(null);
  const alpha = 2 / (length + 1);
  let seed = [];
  let prev = null;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) continue;
    if (prev == null) {
      seed.push(value);
      if (seed.length === length) {
        prev = seed.reduce((a, b) => a + b, 0) / length;
        out[i] = prev;
      }
      continue;
    }
    prev = value * alpha + prev * (1 - alpha);
    out[i] = prev;
  }
  return out;
}
function rma(source, length) {
  const out = new Array(source.length).fill(null);
  const alpha = 1 / length;
  let seed = [];
  let prev = null;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) continue;
    if (prev == null) {
      seed.push(value);
      if (seed.length === length) {
        prev = seed.reduce((a, b) => a + b, 0) / length;
        out[i] = prev;
      }
      continue;
    }
    prev = value * alpha + prev * (1 - alpha);
    out[i] = prev;
  }
  return out;
}
function rsi(source, length = 14) {
  const gains = new Array(source.length).fill(null);
  const losses = new Array(source.length).fill(null);
  for (let i = 1; i < source.length; i++) {
    const prev = source[i - 1];
    const value = source[i];
    if (prev == null || value == null) continue;
    const diff = value - prev;
    gains[i] = Math.max(diff, 0);
    losses[i] = Math.max(-diff, 0);
  }
  const avgGain = rma(gains, length);
  const avgLoss = rma(losses, length);
  return avgGain.map((gain, i) => {
    const loss = avgLoss[i];
    if (gain == null || loss == null) return null;
    if (loss === 0) return 100;
    const rs = gain / loss;
    return 100 - 100 / (1 + rs);
  });
}
function stdev(source, length, population = true) {
  const out = new Array(source.length).fill(null);
  const window2 = [];
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window2.length = 0;
      sum = 0;
      sumSq = 0;
      continue;
    }
    window2.push(value);
    sum += value;
    sumSq += value * value;
    if (window2.length > length) {
      const removed = window2.shift();
      sum -= removed;
      sumSq -= removed * removed;
    }
    if (window2.length === length) {
      const mean = sum / length;
      const variance = sumSq / length - mean * mean;
      const divisor = population ? length : length - 1;
      const scaled = variance * (length / divisor);
      out[i] = Math.sqrt(Math.max(scaled, 0));
    }
  }
  return out;
}
function bbands(source, length = 20, mult = 2) {
  const basis = sma(source, length);
  const dev = stdev(source, length);
  return {
    basis,
    upper: basis.map((value, i) => value == null ? null : value + mult * dev[i]),
    lower: basis.map((value, i) => value == null ? null : value - mult * dev[i])
  };
}
function macd(source, fast = 12, slow = 26, signal = 9) {
  const fastEma = ema(source, fast);
  const slowEma = ema(source, slow);
  const line = fastEma.map(
    (value, i) => value == null || slowEma[i] == null ? null : value - slowEma[i]
  );
  const signalLine = ema(line, signal);
  const histogram = line.map(
    (value, i) => value == null || signalLine[i] == null ? null : value - signalLine[i]
  );
  return { line, signal: signalLine, histogram };
}
function trueRange(high, low, close) {
  const out = new Array(close.length).fill(null);
  for (let i = 0; i < close.length; i++) {
    if (high[i] == null || low[i] == null || close[i] == null) continue;
    if (i === 0 || close[i - 1] == null) {
      out[i] = high[i] - low[i];
      continue;
    }
    out[i] = Math.max(
      high[i] - low[i],
      Math.abs(high[i] - close[i - 1]),
      Math.abs(low[i] - close[i - 1])
    );
  }
  return out;
}
function atr(high, low, close, length = 14) {
  return rma(trueRange(high, low, close), length);
}
function highest(source, length) {
  const out = new Array(source.length).fill(null);
  let window2 = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null) {
      window2 = [];
      continue;
    }
    window2.push(value);
    if (window2.length > length) window2.shift();
    out[i] = Math.max(...window2);
  }
  return out;
}
function lowest(source, length) {
  const out = new Array(source.length).fill(null);
  let window2 = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null) {
      window2 = [];
      continue;
    }
    window2.push(value);
    if (window2.length > length) window2.shift();
    out[i] = Math.min(...window2);
  }
  return out;
}
function change(source, length = 1) {
  return source.map((value, i) => {
    const prev = source[i - length];
    return value == null || prev == null ? null : value - prev;
  });
}
function roc(source, length = 9) {
  return source.map((value, i) => {
    const prev = source[i - length];
    if (value == null || prev == null || prev === 0) return null;
    return (value - prev) / prev * 100;
  });
}
function vwap(high, low, close, volume) {
  const out = new Array(close.length).fill(null);
  let cumulativePriceVolume = 0;
  let cumulativeVolume = 0;
  for (let i = 0; i < close.length; i++) {
    if (high[i] == null || low[i] == null || close[i] == null) continue;
    const typical = (high[i] + low[i] + close[i]) / 3;
    cumulativePriceVolume += typical * (volume[i] || 0);
    cumulativeVolume += volume[i] || 0;
    if (cumulativeVolume > 0) out[i] = cumulativePriceVolume / cumulativeVolume;
  }
  return out;
}
function stochastic(high, low, close, length = 14, smoothK = 3, smoothD = 3) {
  const highestHigh = highest(high, length);
  const lowestLow = lowest(low, length);
  const rawK = close.map((value, i) => {
    if (value == null || highestHigh[i] == null || lowestLow[i] == null) return null;
    const span = highestHigh[i] - lowestLow[i];
    return span === 0 ? 50 : (value - lowestLow[i]) / span * 100;
  });
  const k = sma(rawK, smoothK);
  const d = sma(k, smoothD);
  return { k, d };
}
function wma(source, length) {
  const out = new Array(source.length).fill(null);
  const window2 = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window2.length = 0;
      continue;
    }
    window2.push(value);
    if (window2.length > length) window2.shift();
    if (window2.length === length) {
      let weighted = 0;
      let denominator = 0;
      for (let j = 0; j < length; j++) {
        weighted += window2[j] * (j + 1);
        denominator += j + 1;
      }
      out[i] = weighted / denominator;
    }
  }
  return out;
}
function obv(close, volume) {
  const out = new Array(close.length).fill(null);
  let total = 0;
  for (let i = 0; i < close.length; i++) {
    if (close[i] == null) continue;
    if (i > 0 && close[i - 1] != null) {
      const diff = close[i] - close[i - 1];
      if (diff > 0) total += volume[i] || 0;
      else if (diff < 0) total -= volume[i] || 0;
    }
    out[i] = total;
  }
  return out;
}
function adx(high, low, close, length = 14) {
  const size = close.length;
  const plusDm = new Array(size).fill(null);
  const minusDm = new Array(size).fill(null);
  const range = new Array(size).fill(null);
  for (let i = 1; i < size; i++) {
    if (high[i] == null || low[i] == null || close[i] == null) continue;
    const upMove = high[i] - high[i - 1];
    const downMove = low[i - 1] - low[i];
    plusDm[i] = upMove > downMove && upMove > 0 ? upMove : 0;
    minusDm[i] = downMove > upMove && downMove > 0 ? downMove : 0;
    range[i] = Math.max(
      high[i] - low[i],
      Math.abs(high[i] - close[i - 1]),
      Math.abs(low[i] - close[i - 1])
    );
  }
  const smoothedRange = rma(range, length);
  const smoothedPlus = rma(plusDm, length);
  const smoothedMinus = rma(minusDm, length);
  const ratio = (value, i) => value == null || smoothedRange[i] == null || smoothedRange[i] === 0 ? null : 100 * value / smoothedRange[i];
  const plusDI = smoothedPlus.map((value, i) => ratio(value, i));
  const minusDI = smoothedMinus.map((value, i) => ratio(value, i));
  const dx = plusDI.map((plus, i) => {
    const minus = minusDI[i];
    if (plus == null || minus == null || plus + minus === 0) return null;
    return 100 * Math.abs(plus - minus) / (plus + minus);
  });
  return { adx: rma(dx, length), plusDI, minusDI };
}
function donchian(high, low, length = 20) {
  const upper = highest(high, length);
  const lower = lowest(low, length);
  const middle = upper.map(
    (value, i) => value == null || lower[i] == null ? null : (value + lower[i]) / 2
  );
  return { upper, middle, lower };
}
function supertrend(high, low, close, factor = 3, atrLength = 10) {
  const size = close.length;
  const atrValues = atr(high, low, close, atrLength);
  const upper = new Array(size).fill(null);
  const lower = new Array(size).fill(null);
  const line = new Array(size).fill(null);
  const direction = new Array(size).fill(null);
  for (let i = 0; i < size; i++) {
    if (atrValues[i] == null || high[i] == null || low[i] == null || close[i] == null) continue;
    const midpoint = (high[i] + low[i]) / 2;
    const rawUpper = midpoint + factor * atrValues[i];
    const rawLower = midpoint - factor * atrValues[i];
    if (i === 0 || upper[i - 1] == null || lower[i - 1] == null) {
      upper[i] = rawUpper;
      lower[i] = rawLower;
      direction[i] = 1;
    } else {
      upper[i] = rawUpper < upper[i - 1] || close[i - 1] > upper[i - 1] ? rawUpper : upper[i - 1];
      lower[i] = rawLower > lower[i - 1] || close[i - 1] < lower[i - 1] ? rawLower : lower[i - 1];
      if (close[i] > upper[i - 1]) direction[i] = 1;
      else if (close[i] < lower[i - 1]) direction[i] = -1;
      else direction[i] = direction[i - 1] ?? 1;
    }
    line[i] = direction[i] === 1 ? lower[i] : upper[i];
  }
  return { line, upper, lower, direction };
}
function crossover(a, b) {
  return a.map((value, i) => {
    if (i === 0) return false;
    const prevA = a[i - 1];
    const prevB = b[i - 1];
    const nowB = b[i];
    if (value == null || prevA == null || prevB == null || nowB == null) return false;
    return prevA <= prevB && value > nowB;
  });
}
function crossunder(a, b) {
  return a.map((value, i) => {
    if (i === 0) return false;
    const prevA = a[i - 1];
    const prevB = b[i - 1];
    const nowB = b[i];
    if (value == null || prevA == null || prevB == null || nowB == null) return false;
    return prevA >= prevB && value < nowB;
  });
}
function add(a, b) {
  return a.map((value, i) => value == null || b[i] == null ? null : value + b[i]);
}
function subtract(a, b) {
  return a.map((value, i) => value == null || b[i] == null ? null : value - b[i]);
}
function multiply(a, b) {
  return a.map((value, i) => value == null || b[i] == null ? null : value * b[i]);
}
function scale(source, factor) {
  return source.map((value) => value == null ? null : value * factor);
}
function last(source) {
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] != null) return source[i];
  }
  return null;
}

// src/indicators.ts
var PALETTE = ["#4c9aff", "#f2c14e", "#a78bfa", "#22c3e6", "#ff9f43", "#26a69a", "#ef5350"];
function sanitizeSeries(values) {
  if (!Array.isArray(values) && !ArrayBuffer.isView(values)) {
    throw new Error("plot() expects an array of numbers (one per candle).");
  }
  const out = new Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    out[i] = typeof value === "number" && Number.isFinite(value) ? value : null;
  }
  return out;
}
function runIndicator(definition, candles, inputValues = {}, context = {}) {
  const plots = [];
  const levels = [];
  const markers = [];
  const inputs = [];
  const boxes = [];
  const lines = [];
  const labels = [];
  let pane = definition.pane === "separate" ? "separate" : "overlay";
  let precision = null;
  let outputCalls = 0;
  const candleCount = candles.close.length;
  const indicator = (options = {}) => {
    if (options.pane) pane = options.pane === "separate" ? "separate" : "overlay";
    if (Number.isFinite(options.precision)) precision = options.precision;
  };
  const pushPlot = (type, values, options = {}) => {
    outputCalls += 1;
    plots.push({
      type,
      values: sanitizeSeries(values),
      title: options.title || type,
      color: options.color || PALETTE[plots.length % PALETTE.length],
      colorUp: options.colorUp || "#26a69a",
      colorDown: options.colorDown || "#ef5350",
      width: Number.isFinite(options.width) ? options.width : 1.5,
      dash: Array.isArray(options.dash) ? options.dash : null
    });
  };
  const plot = (values, options) => pushPlot("line", values, options);
  const area = (values, options) => pushPlot("area", values, options);
  const histogram = (values, options) => pushPlot("histogram", values, options);
  const addLevel = (value, options = {}) => {
    if (typeof value === "number" && Number.isFinite(value)) {
      levels.push({ value, color: options.color || "#5c6270", dash: [4, 4] });
    }
  };
  const levelList = (list) => {
    for (const entry of list || []) {
      if (entry && typeof entry === "object") addLevel(entry.value, entry);
      else addLevel(entry);
    }
  };
  const box = (x1, x2, top, bottom, options = {}) => {
    outputCalls += 1;
    if (![x1, x2, top, bottom].every((value) => Number.isFinite(Number(value)))) return;
    boxes.push({
      x1: Number(x1),
      x2: Number(x2),
      top: Number(top),
      bottom: Number(bottom),
      color: options.color || "#2962ff",
      opacity: Number.isFinite(options.opacity) ? options.opacity : 0.15,
      border: options.border || null,
      borderOpacity: Number.isFinite(options.borderOpacity) ? options.borderOpacity : 0.8,
      borderWidth: Number.isFinite(options.borderWidth) ? options.borderWidth : 1
    });
  };
  const seg = (x1, y1, x2, y2, options = {}) => {
    outputCalls += 1;
    if (![x1, y1, x2, y2].every((value) => Number.isFinite(Number(value)))) return;
    lines.push({
      x1: Number(x1),
      y1: Number(y1),
      x2: Number(x2),
      y2: Number(y2),
      color: options.color || "#787b86",
      width: Number.isFinite(options.width) ? options.width : 1,
      dash: Array.isArray(options.dash) ? options.dash : null
    });
  };
  const label = (x, y, options = {}) => {
    outputCalls += 1;
    if (!Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return;
    labels.push({
      x: Number(x),
      y: Number(y),
      text: options.text == null ? "" : String(options.text),
      color: options.color || "#dfe4ee",
      align: options.align === "left" ? "left" : options.align === "center" ? "center" : "right",
      size: Number.isFinite(options.size) ? options.size : 10,
      background: options.background || null
    });
  };
  const marker = (index, options = {}) => {
    outputCalls += 1;
    const at = Number(index);
    if (!Number.isInteger(at) || at < 0 || at >= candleCount) return;
    markers.push({
      index: at,
      price: Number.isFinite(options.price) ? options.price : null,
      text: options.text == null ? "" : String(options.text),
      color: options.color || "#f2c14e",
      position: options.position === "below" ? "below" : "above"
    });
  };
  const input = {
    number(label2, fallback) {
      if (!inputs.some((item) => item.label === label2)) {
        inputs.push({ label: label2, type: "number", default: fallback });
      }
      const value = inputValues[label2];
      return value !== void 0 && value !== null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : fallback;
    },
    bool(label2, fallback) {
      if (!inputs.some((item) => item.label === label2)) {
        inputs.push({ label: label2, type: "bool", default: Boolean(fallback) });
      }
      const value = inputValues[label2];
      if (value === void 0 || value === null || value === "") return Boolean(fallback);
      return value === true || value === "true" || value === 1;
    },
    string(label2, fallback) {
      if (!inputs.some((item) => item.label === label2)) {
        inputs.push({ label: label2, type: "string", default: String(fallback ?? "") });
      }
      const value = inputValues[label2];
      return value === void 0 || value === null ? fallback : String(value);
    }
  };
  try {
    const compiled = new Function(
      "candles",
      "ta",
      "input",
      "plot",
      "area",
      "histogram",
      "levels",
      "hline",
      "indicator",
      "marker",
      "box",
      "seg",
      "label",
      "ctx",
      definition.code
    );
    compiled(
      candles,
      ta_exports,
      input,
      plot,
      area,
      histogram,
      levelList,
      addLevel,
      indicator,
      marker,
      box,
      seg,
      label,
      context || {}
    );
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) };
  }
  if (!outputCalls && !definition.allowEmpty) {
    return { ok: false, error: "The script produced no output. Call plot(), area(), histogram(), marker() or box()." };
  }
  for (const entry of plots) {
    entry.values = entry.values.slice(0, candleCount);
  }
  return {
    ok: true,
    pane,
    plots,
    levels,
    markers,
    boxes,
    lines,
    labels,
    precision,
    inputs,
    name: definition.name
  };
}
var INDICATOR_TEMPLATE = `// Scripting API ------------------------------------------------------------
//   candles  { time, open, high, low, close, volume } - arrays, one per bar
//   ta       sma, ema, wma, rma, rsi, stdev, bbands, macd, atr, adx, obv,
//            highest, lowest, donchian, supertrend, vwap, stochastic, roc,
//            change, crossover, crossunder, add, subtract, multiply, scale
//   input.number(label, default) / input.bool(...) / input.string(...)
//   plot(values, { title, color, width })  area(values, {...})
//   histogram(values, { title, colorUp, colorDown })
//   levels([30, 70])  hline(value, { color })
//   marker(barIndex, { text, color, position: 'above' | 'below', price })
//   box(x1, x2, top, bottom, { color, opacity, border })
//   seg(x1, y1, x2, y2, { color, dash, width })  label(barIndex, price, { text, color, align })
//   ctx.meta / ctx.precision  - symbol metadata and the chart's tick size
//   indicator({ pane: 'overlay' | 'separate', precision: 2 })
// Values must be null while there is not enough history to calculate them.

indicator({ pane: 'overlay' })

const length = input.number('Length', 20)
const trend = ta.ema(candles.close, length)

plot(trend, { title: \`EMA \${length}\`, color: '#22c3e6', width: 2 })
`;
var LUX_HELPERS = `
function luxPivots(length, rightLength) {
  const n = candles.high.length
  const len = Math.max(1, Math.round(length))
  const right = rightLength == null ? len : Math.max(1, Math.round(rightLength))
  const highs = []
  const lows = []
  for (let i = len; i < n - right; i++) {
    let isHigh = true
    let isLow = true
    for (let j = i - len; j <= i + right; j++) {
      if (j === i) continue
      if (candles.high[j] >= candles.high[i]) isHigh = false
      if (candles.low[j] <= candles.low[i]) isLow = false
      if (!isHigh && !isLow) break
    }
    if (isHigh) highs.push({ index: i, at: i + right, price: candles.high[i] })
    if (isLow) lows.push({ index: i, at: i + right, price: candles.low[i] })
  }
  return { highs, lows }
}

function luxAtr(length) {
  const n = candles.close.length
  let total = 0
  let count = 0
  for (let i = Math.max(1, n - length); i < n; i++) {
    const prev = candles.close[i - 1]
    total += Math.max(candles.high[i] - candles.low[i], Math.abs(candles.high[i] - prev), Math.abs(candles.low[i] - prev))
    count++
  }
  return count ? total / count : 0
}

function luxStructure(length) {
  const n = candles.close.length
  const len = Math.max(1, Math.round(length))
  const pivots = luxPivots(len)
  const events = []
  let lastHigh = null
  let lastLow = null
  let trend = 0
  let hi = 0
  let lo = 0
  for (let i = len + 1; i < n; i++) {
    while (hi < pivots.highs.length && pivots.highs[hi].at <= i) {
      lastHigh = pivots.highs[hi]
      hi++
    }
    while (lo < pivots.lows.length && pivots.lows[lo].at <= i) {
      lastLow = pivots.lows[lo]
      lo++
    }
    if (lastHigh && !lastHigh.broken && candles.close[i] > lastHigh.price) {
      events.push({ type: 'bull', index: i, level: lastHigh.price, pivotIndex: lastHigh.index, choch: trend < 0 })
      lastHigh.broken = true
      trend = 1
    }
    if (lastLow && !lastLow.broken && candles.close[i] < lastLow.price) {
      events.push({ type: 'bear', index: i, level: lastLow.price, pivotIndex: lastLow.index, choch: trend > 0 })
      lastLow.broken = true
      trend = -1
    }
  }
  return { pivots, events }
}

function luxOrderBlocks(events, maxBlocks, projection) {
  const found = []
  // Every block projects the same distance from its origin bar, so the boxes
  // read as one consistent set instead of some long and some stubby.
  const span = Math.max(4, Math.round(projection || 60))
  const recent = events.slice(-Math.max(6, Math.round(maxBlocks) * 2))
  for (const event of recent) {
    let left = -1
    const from = Math.max(0, event.index - 40)
    for (let j = event.index - 1; j >= from; j--) {
      const opposite = event.type === 'bull' ? candles.close[j] < candles.open[j] : candles.close[j] > candles.open[j]
      if (opposite) { left = j; break }
    }
    if (left < 0) continue
    const top = candles.high[left]
    const bottom = candles.low[left]
    let end = left + span
    let mitigated = false
    for (let j = left + 1; j < candles.close.length; j++) {
      const broken = event.type === 'bull' ? candles.close[j] < bottom : candles.close[j] > top
      if (broken) { end = Math.min(j, left + span); mitigated = true; break }
    }
    if (end <= left) end = left + 2
    found.push({ type: event.type, left, top, bottom, end, mitigated })
  }
  return found.slice(-maxBlocks)
}

function luxFvgs(maxGaps, extend) {
  const gaps = []
  const n = candles.close.length
  for (let i = 2; i < n; i++) {
    if (candles.low[i] > candles.high[i - 2]) {
      gaps.push({ bull: true, left: i - 2, index: i, top: candles.low[i], bottom: candles.high[i - 2] })
    }
    if (candles.high[i] < candles.low[i - 2]) {
      gaps.push({ bull: false, left: i - 2, index: i, top: candles.low[i - 2], bottom: candles.high[i] })
    }
  }
  const kept = gaps.slice(-Math.max(1, Math.round(maxGaps)))
  for (const gap of kept) {
    gap.end = n - 1 + extend
    for (let j = gap.index + 1; j < n; j++) {
      const filled = gap.bull ? candles.close[j] < gap.bottom : candles.close[j] > gap.top
      if (filled) { gap.end = j; break }
    }
  }
  return kept
}

function luxEqhl(pivots, tolerance, maxPairs) {
  const pairs = []
  let prevHigh = null
  let prevLow = null
  for (const pivot of pivots.highs) {
    if (prevHigh && pivot.index - prevHigh.index <= 120 && Math.abs(pivot.price - prevHigh.price) <= tolerance) {
      pairs.push({ bull: false, a: prevHigh, b: pivot })
    }
    prevHigh = pivot
  }
  for (const pivot of pivots.lows) {
    if (prevLow && pivot.index - prevLow.index <= 120 && Math.abs(pivot.price - prevLow.price) <= tolerance) {
      pairs.push({ bull: true, a: prevLow, b: pivot })
    }
    prevLow = pivot
  }
  return pairs.slice(-maxPairs)
}
`;
var BUILTIN_INDICATORS = [
  {
    // Rendered by the chart's dedicated volume strip rather than the generic
    // pane renderer, so it can keep the candle-direction colours and the
    // compact strip height. The app toggles it like any other indicator.
    id: "builtin:volume",
    name: "Volume",
    short: "VOL",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 0 })
histogram(candles.volume, { title: 'Volume', colorUp: '#26a69a', colorDown: '#ef5350' })
`
  },
  {
    id: "builtin:sma",
    name: "Simple Moving Average",
    short: "SMA",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.sma(candles.close, length), {
  title: 'SMA ' + length,
  color: '#f2c14e',
  width: 2,
})
`
  },
  {
    id: "builtin:ema",
    name: "Exponential Moving Average",
    short: "EMA",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 50)
plot(ta.ema(candles.close, length), {
  title: 'EMA ' + length,
  color: '#4c9aff',
  width: 2,
})
`
  },
  {
    id: "builtin:wma",
    name: "Weighted Moving Average",
    short: "WMA",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.wma(candles.close, length), {
  title: 'WMA ' + length,
  color: '#a78bfa',
  width: 2,
})
`
  },
  {
    id: "builtin:bbands",
    name: "Bollinger Bands",
    short: "BB",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const mult = input.number('Std Dev', 2)
const bands = ta.bbands(candles.close, length, mult)

plot(bands.upper, { title: 'Upper', color: '#7a5cff', width: 1.2 })
plot(bands.basis, { title: 'Basis', color: '#aab2c5', width: 1.2 })
plot(bands.lower, { title: 'Lower', color: '#7a5cff', width: 1.2 })
`
  },
  {
    id: "builtin:donchian",
    name: "Donchian Channels",
    short: "DC",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const channels = ta.donchian(candles.high, candles.low, length)

plot(channels.upper, { title: 'Upper', color: '#26a69a', width: 1.4 })
plot(channels.middle, { title: 'Middle', color: '#aab2c5', width: 1.2 })
plot(channels.lower, { title: 'Lower', color: '#ef5350', width: 1.4 })
`
  },
  {
    id: "builtin:supertrend",
    name: "Supertrend",
    short: "ST",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const factor = input.number('Factor', 3)
const atrLength = input.number('ATR length', 10)
const trend = ta.supertrend(candles.high, candles.low, candles.close, factor, atrLength)

plot(trend.line, { title: 'Supertrend', color: '#22c3e6', width: 2 })

for (let i = 1; i < trend.direction.length; i++) {
  if (trend.direction[i] !== trend.direction[i - 1]) {
    marker(i, { text: 'flip', color: '#f2c14e', position: 'above' })
  }
}
`
  },
  {
    id: "builtin:vwap",
    name: "VWAP",
    short: "VWAP",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
plot(ta.vwap(candles.high, candles.low, candles.close, candles.volume), {
  title: 'VWAP',
  color: '#22c3e6',
  width: 2,
})
`
  },
  {
    id: "builtin:emacross",
    name: "EMA Cross Signals",
    short: "XA",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
const fastLength = input.number('Fast length', 9)
const slowLength = input.number('Slow length', 21)
const fast = ta.ema(candles.close, fastLength)
const slow = ta.ema(candles.close, slowLength)

plot(fast, { title: 'EMA ' + fastLength, color: '#4c9aff', width: 1.6 })
plot(slow, { title: 'EMA ' + slowLength, color: '#f2c14e', width: 1.6 })

const up = ta.crossover(fast, slow)
const down = ta.crossunder(fast, slow)
for (let i = 0; i < up.length; i++) {
  if (up[i]) marker(i, { text: 'B', color: '#26a69a', position: 'below' })
  if (down[i]) marker(i, { text: 'S', color: '#ef5350', position: 'above' })
}
`
  },
  {
    id: "builtin:rsi",
    name: "Relative Strength Index",
    short: "RSI",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
plot(ta.rsi(candles.close, length), {
  title: 'RSI ' + length,
  color: '#a78bfa',
  width: 2,
})
levels([30, 70])
`
  },
  {
    id: "builtin:macd",
    name: "MACD",
    short: "MACD",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 3 })
const fast = input.number('Fast', 12)
const slow = input.number('Slow', 26)
const signalLength = input.number('Signal', 9)
const result = ta.macd(candles.close, fast, slow, signalLength)

histogram(result.histogram, { title: 'Histogram', colorUp: '#26a69a', colorDown: '#ef5350' })
plot(result.line, { title: 'MACD', color: '#4c9aff', width: 2 })
plot(result.signal, { title: 'Signal', color: '#f2c14e', width: 2 })
levels([0])
`
  },
  {
    id: "builtin:stoch",
    name: "Stochastic",
    short: "STOCH",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const smooth = input.number('Smooth', 3)
const result = ta.stochastic(candles.high, candles.low, candles.close, length, smooth, smooth)

plot(result.k, { title: '%K', color: '#4c9aff', width: 2 })
plot(result.d, { title: '%D', color: '#f2c14e', width: 2 })
levels([20, 80])
`
  },
  {
    id: "builtin:adx",
    name: "Average Directional Index",
    short: "ADX",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const result = ta.adx(candles.high, candles.low, candles.close, length)

plot(result.adx, { title: 'ADX', color: '#f2c14e', width: 2 })
plot(result.plusDI, { title: '+DI', color: '#26a69a', width: 1.4 })
plot(result.minusDI, { title: '-DI', color: '#ef5350', width: 1.4 })
levels([25])
`
  },
  {
    id: "builtin:atr",
    name: "Average True Range",
    short: "ATR",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 4 })
const length = input.number('Length', 14)
plot(ta.atr(candles.high, candles.low, candles.close, length), {
  title: 'ATR ' + length,
  color: '#ff9f43',
  width: 2,
})
`
  },
  {
    id: "builtin:obv",
    name: "On Balance Volume",
    short: "OBV",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 0 })
plot(ta.obv(candles.close, candles.volume), {
  title: 'OBV',
  color: '#22c3e6',
  width: 2,
})
`
  },
  {
    id: "builtin:lux-smc",
    name: "Smart Money Concepts (SMC) [LuxAlgo]",
    short: "SMC",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const swingLength = input.number('Swing length', 10)
const showStructure = input.bool('Market structure (BOS / CHoCH)', true)
const showSwingPoints = input.bool('Swing points (HH / HL / LH / LL)', false)
const showOb = input.bool('Order blocks', true)
const maxOb = input.number('Max order blocks', 5)
const obProjection = input.number('Order block projection (bars)', 60)
const showFvg = input.bool('Fair value gaps', true)
const maxFvg = input.number('Max FVGs', 20)
const fvgExtend = input.number('FVG extension (bars)', 20)
const showEq = input.bool('Equal highs / lows', true)
const showPremium = input.bool('Premium / discount zones', true)

const bullCol = '#26a69a'
const bearCol = '#ef5350'
const neutralCol = '#ffb74d'
const structure = luxStructure(swingLength)

if (showStructure) {
  for (const event of structure.events) {
    const color = event.choch ? neutralCol : event.type === 'bull' ? bullCol : bearCol
    label(event.index, event.level, {
      text: event.choch ? 'CHoCH' : 'BOS',
      color: color,
      align: event.type === 'bull' ? 'right' : 'left',
      size: 10,
    })
    seg(event.pivotIndex, event.level, event.index, event.level, {
      color: color,
      width: 1,
      dash: event.choch ? [4, 4] : [],
    })
  }
}

if (showSwingPoints) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  for (let i = 0; i < highs.length; i++) {
    const kind = i > 0 && highs[i].price > highs[i - 1].price ? 'HH' : 'LH'
    label(highs[i].index, highs[i].price, { text: kind, color: bearCol, align: 'center', size: 9 })
  }
  for (let i = 0; i < lows.length; i++) {
    const kind = i > 0 && lows[i].price < lows[i - 1].price ? 'LL' : 'HL'
    label(lows[i].index, lows[i].price, { text: kind, color: bullCol, align: 'center', size: 9 })
  }
}

if (showOb) {
  for (const ob of luxOrderBlocks(structure.events, maxOb, obProjection)) {
    if (ob.mitigated) continue
    const color = ob.type === 'bull' ? bullCol : bearCol
    box(ob.left, ob.end, ob.top, ob.bottom, {
      color: color,
      opacity: 0.16,
      border: color,
      borderOpacity: 0.7,
    })
  }
}

if (showFvg) {
  for (const gap of luxFvgs(maxFvg, fvgExtend)) {
    if (gap.end <= gap.left) continue
    const color = gap.bull ? bullCol : bearCol
    box(gap.left, gap.end, gap.top, gap.bottom, { color: color, opacity: 0.14 })
  }
}

if (showEq) {
  const tolerance = Math.max(luxAtr(200) * 0.1, 0.0000001)
  for (const pair of luxEqhl(structure.pivots, tolerance, 6)) {
    const color = pair.bull ? bullCol : bearCol
    label(pair.b.index, pair.b.price, {
      text: pair.bull ? 'EQL' : 'EQH',
      color: color,
      align: 'center',
      size: 9,
    })
    seg(pair.a.index, pair.a.price, pair.b.index, pair.b.price, { color: color, width: 1, dash: [3, 3] })
  }
}

if (showPremium) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  if (highs.length && lows.length) {
    const top = highs[highs.length - 1].price
    const bottom = lows[lows.length - 1].price
    if (top > bottom) {
      const middle = (top + bottom) / 2
      const right = candles.close.length - 1
      box(0, right, top, middle, { color: bearCol, opacity: 0.05 })
      box(0, right, middle, bottom, { color: bullCol, opacity: 0.05 })
      seg(0, middle, right, middle, { color: '#787b86', width: 1, dash: [4, 4] })
      label(right, middle, { text: 'EQ', color: '#9aa4b8', align: 'left', size: 9 })
    }
  }
}
`
  },
  {
    id: "builtin:lux-fvg",
    name: "Fair Value Gaps [LuxAlgo]",
    short: "FVG",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const maxGaps = input.number('Max gaps', 24)
const extend = input.number('Extend (bars)', 20)
const showLabels = input.bool('Labels', false)
const bullCol = '#26a69a'
const bearCol = '#ef5350'

for (const gap of luxFvgs(maxGaps, extend)) {
  if (gap.end <= gap.left) continue
  const color = gap.bull ? bullCol : bearCol
  box(gap.left, gap.end, gap.top, gap.bottom, {
    color: color,
    opacity: 0.16,
    border: color,
    borderOpacity: 0.5,
  })
  if (showLabels) {
    label(gap.end, (gap.top + gap.bottom) / 2, {
      text: 'FVG',
      color: color,
      align: 'right',
      size: 9,
    })
  }
}
`
  },
  {
    id: "builtin:lux-orderblocks",
    name: "Order Blocks [LuxAlgo]",
    short: "OB",
    pane: "overlay",
    // A quiet timeframe can legitimately have no unmitigated block. That must
    // read as "nothing to draw", not as a broken study that vanishes.
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const swingLength = input.number('Swing length', 10)
const maxBlocks = input.number('Max blocks', 5)
const projection = input.number('Projection (bars)', 60)
const showMitigated = input.bool('Show mitigated blocks', false)
const structure = luxStructure(swingLength)

for (const ob of luxOrderBlocks(structure.events, maxBlocks * 4, projection)) {
  if (ob.mitigated && !showMitigated) continue
  const color = ob.type === 'bull' ? '#26a69a' : '#ef5350'
  box(ob.left, ob.end, ob.top, ob.bottom, {
    color: color,
    opacity: ob.mitigated ? 0.06 : 0.16,
    border: ob.mitigated ? null : color,
    borderOpacity: 0.7,
  })
}
`
  },
  {
    id: "builtin:lux-marketstructure",
    name: "Market Structure (BOS / CHoCH) [LuxAlgo]",
    short: "MS",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const swingLength = input.number('Swing length', 10)
const showSwings = input.bool('Swing points', false)
const structure = luxStructure(swingLength)
const bullCol = '#26a69a'
const bearCol = '#ef5350'
const neutralCol = '#ffb74d'

for (const event of structure.events) {
  const color = event.choch ? neutralCol : event.type === 'bull' ? bullCol : bearCol
  label(event.index, event.level, {
    text: event.choch ? 'CHoCH' : 'BOS',
    color: color,
    align: event.type === 'bull' ? 'right' : 'left',
    size: 10,
  })
  seg(event.pivotIndex, event.level, event.index, event.level, {
    color: color,
    width: 1,
    dash: event.choch ? [4, 4] : [],
  })
}

if (showSwings) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  for (let i = 0; i < highs.length; i++) {
    const kind = i > 0 && highs[i].price > highs[i - 1].price ? 'HH' : 'LH'
    label(highs[i].index, highs[i].price, { text: kind, color: bearCol, align: 'center', size: 9 })
  }
  for (let i = 0; i < lows.length; i++) {
    const kind = i > 0 && lows[i].price < lows[i - 1].price ? 'LL' : 'HL'
    label(lows[i].index, lows[i].price, { text: kind, color: bullCol, align: 'center', size: 9 })
  }
}
`
  },
  {
    id: "builtin:lux-sr",
    name: "Support & Resistance Levels with Breaks [LuxAlgo]",
    allowEmpty: true,
    short: "S/R",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const leftBars = input.number('Left bars', 15)
const rightBars = input.number('Right bars', 15)
const maxLevels = input.number('Max levels per side', 6)
const showBreaks = input.bool('Show breaks', true)
const pivots = luxPivots(leftBars, rightBars)
const n = candles.close.length

function drawLevels(list, isResistance) {
  const color = isResistance ? '#ef5350' : '#4c9aff'
  const recent = list.slice(-maxLevels)
  for (const pivot of recent) {
    let end = n - 1
    let brokenAt = -1
    for (let j = pivot.at; j < n; j++) {
      const broken = isResistance ? candles.close[j] > pivot.price : candles.close[j] < pivot.price
      if (broken) { end = j; brokenAt = j; break }
    }
    seg(pivot.index, pivot.price, end, pivot.price, { color: color, width: 1.3 })
    label(end, pivot.price, {
      text: isResistance ? 'R' : 'S',
      color: color,
      align: 'left',
      size: 9,
    })
    if (showBreaks && brokenAt >= 0) {
      marker(brokenAt, {
        text: 'B',
        color: color,
        position: isResistance ? 'above' : 'below',
      })
    }
  }
}

drawLevels(pivots.highs, true)
drawLevels(pivots.lows, false)
`
  },
  {
    id: "builtin:lux-trendlines",
    name: "Trendlines with Breaks [LuxAlgo]",
    allowEmpty: true,
    short: "TL",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const swingLength = input.number('Swing length', 8)
const maxLines = input.number('Max trendlines per side', 3)
const extend = input.number('Extend (bars)', 20)
const pivots = luxPivots(swingLength)
const n = candles.close.length

function drawTrendlines(list, isHigh) {
  const color = isHigh ? '#ef5350' : '#26a69a'
  const limit = Math.min(list.length - 1, maxLines)
  for (let k = 0; k < limit; k++) {
    const first = list[list.length - 1 - k - 1]
    const second = list[list.length - 1 - k]
    if (!first || !second || second.index <= first.index) continue
    const slope = (second.price - first.price) / (second.index - first.index)
    const at = (index) => first.price + slope * (index - first.index)
    const sideAbove = candles.close[second.at] > at(second.at)
    let end = n - 1 + extend
    let brokenAt = -1
    for (let j = second.at; j < n; j++) {
      const lineValue = at(j)
      const broken = sideAbove ? candles.close[j] < lineValue : candles.close[j] > lineValue
      if (broken) { end = j; brokenAt = j; break }
    }
    seg(first.index, first.price, end, at(end), { color: color, width: 1.2 })
    if (brokenAt >= 0) {
      label(brokenAt, at(brokenAt), {
        text: 'Break',
        color: color,
        align: 'center',
        size: 9,
      })
    }
  }
}

drawTrendlines(pivots.highs, true)
drawTrendlines(pivots.lows, false)
`
  },
  {
    id: "builtin:lux-eqhl",
    name: "Equal Highs & Lows [LuxAlgo]",
    allowEmpty: true,
    short: "EQH/EQL",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const swingLength = input.number('Swing length', 5)
const threshold = input.number('Threshold (ATR)', 0.1)
const maxPairs = input.number('Max pairs', 8)
const pivots = luxPivots(swingLength)
const tolerance = Math.max(luxAtr(200) * threshold, 0.0000001)

for (const pair of luxEqhl(pivots, tolerance, maxPairs)) {
  const color = pair.bull ? '#26a69a' : '#ef5350'
  label(pair.b.index, pair.b.price, {
    text: pair.bull ? 'EQL' : 'EQH',
    color: color,
    align: 'center',
    size: 9,
  })
  seg(pair.a.index, pair.a.price, pair.b.index, pair.b.price, { color: color, width: 1, dash: [3, 3] })
}
`
  },
  {
    id: "builtin:lux-nwe",
    name: "Nadaraya-Watson Envelope [LuxAlgo]",
    short: "NWE",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })

const bandwidth = input.number('Bandwidth', 8)
const multiplier = input.number('Multiplier', 3)
const lookback = Math.max(10, Math.round(input.number('Lookback', 200)))
const n = candles.close.length
const basis = new Array(n).fill(null)
const upper = new Array(n).fill(null)
const lower = new Array(n).fill(null)
const bw = Math.max(1, bandwidth)
const windowSize = Math.max(8, Math.round(bw * 4))

for (let i = 0; i < n; i++) {
  let weightSum = 0
  let valueSum = 0
  const from = Math.max(0, i - Math.min(lookback, windowSize))
  for (let j = from; j <= i; j++) {
    const weight = Math.exp(-Math.pow(i - j, 2) / (2 * bw * bw))
    weightSum += weight
    valueSum += weight * candles.close[j]
  }
  if (!weightSum) continue
  const ma = valueSum / weightSum
  let error = 0
  for (let j = from; j <= i; j++) {
    const weight = Math.exp(-Math.pow(i - j, 2) / (2 * bw * bw))
    error += weight * Math.pow(candles.close[j] - ma, 2)
  }
  const rmse = Math.sqrt(error / weightSum)
  basis[i] = ma
  upper[i] = ma + multiplier * rmse
  lower[i] = ma - multiplier * rmse
}

plot(basis, { title: 'Basis', color: '#4c9aff', width: 1.6 })
plot(upper, { title: 'Upper', color: '#ef5350', width: 1.1 })
plot(lower, { title: 'Lower', color: '#26a69a', width: 1.1 })
`
  },
  {
    id: "builtin:lux-volumeprofile",
    name: "Volume Profile [LuxAlgo]",
    short: "VP",
    pane: "overlay",
    code: `indicator({ pane: 'overlay' })

const lookback = Math.max(10, Math.round(input.number('Lookback (bars)', 200)))
const rows = Math.max(2, Math.round(input.number('Rows', 30)))
const valueArea = input.number('Value area %', 70)
const showPoc = input.bool('Highlight POC', true)
const n = candles.close.length
const from = Math.max(0, n - lookback)
let low = Infinity
let high = -Infinity
for (let i = from; i < n; i++) {
  low = Math.min(low, candles.low[i])
  high = Math.max(high, candles.high[i])
}
if (!Number.isFinite(low) || !Number.isFinite(high) || high <= low) throw new Error('Not enough price range for a volume profile.')

const bins = new Array(rows).fill(0)
const step = (high - low) / rows
for (let i = from; i < n; i++) {
  const volume = candles.volume[i] || 0
  const first = Math.max(0, Math.min(rows - 1, Math.floor((candles.low[i] - low) / step)))
  const last = Math.max(0, Math.min(rows - 1, Math.floor((candles.high[i] - low) / step)))
  const spread = last - first + 1
  for (let b = first; b <= last; b++) bins[b] += volume / spread
}

let maxVolume = 0
let poc = 0
let totalVolume = 0
for (let b = 0; b < rows; b++) {
  totalVolume += bins[b]
  if (bins[b] > maxVolume) { maxVolume = bins[b]; poc = b }
}

const order = []
for (let b = 0; b < rows; b++) order.push(b)
order.sort((a, b) => bins[b] - bins[a])
const selected = new Set()
let covered = 0
for (const b of order) {
  selected.add(b)
  covered += bins[b]
  if (totalVolume && covered / totalVolume >= valueArea / 100) break
}

const right = n - 1
const width = Math.max(8, Math.min(80, Math.round(lookback * 0.3)))
for (let b = 0; b < rows; b++) {
  const ratio = maxVolume ? bins[b] / maxVolume : 0
  if (ratio <= 0.01) continue
  const bottom = low + step * b
  const top = bottom + step
  const left = right - width * ratio
  box(left, right, top, bottom, {
    color: selected.has(b) ? '#4c9aff' : '#5c6270',
    opacity: 0.16,
  })
}

if (showPoc) {
  const pocBottom = low + step * poc
  const pocTop = pocBottom + step
  box(right - width, right, pocTop, pocBottom, { color: '#ffb74d', opacity: 0.28, border: '#ffb74d' })
  label(right, (pocTop + pocBottom) / 2, {
    text: 'POC ' + pocBottom.toFixed(ctx.precision || 2),
    color: '#ffb74d',
    align: 'left',
    size: 9,
  })
}
`
  },
  {
    id: "builtin:sessions",
    name: "Trading Sessions",
    short: "SESSIONS",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })

// Trading Sessions, ported from the TradingView sessions indicator.
// Wall-clock times come from IANA zones, so London/New York automatically
// follow daylight-saving changes (no fixed GMT offsets).
const interval = String(ctx.meta && ctx.meta.interval || '')
if (interval === '1d' || interval === '1wk' || interval === '1mo') return

const showNames = input.bool('Show session names', true)
const showOC = input.bool('Draw session open and close lines', true)
const showRange = input.bool('Show tick range for each session', true)
const showAverage = input.bool('Show average price per session', true)
const showTokyo = input.bool('Show first session', true)
const showLondon = input.bool('Show second session', true)
const showNewYork = input.bool('Show third session', true)
const tokyoTime = input.string('First session time', '0900-1500')
const tokyoZone = input.string('First session timezone', 'Asia/Tokyo')
const londonTime = input.string('Second session time', '0830-1630')
const londonZone = input.string('Second session timezone', 'Europe/London')
const nyTime = input.string('Third session time', '0930-1600')
const nyZone = input.string('Third session timezone', 'America/New_York')

const specs = [
  { show: showTokyo, name: 'Tokyo', session: tokyoTime, tz: tokyoZone, color: '#2962FF' },
  { show: showLondon, name: 'London', session: londonTime, tz: londonZone, color: '#FF9800' },
  { show: showNewYork, name: 'New York', session: nyTime, tz: nyZone, color: '#089981' },
]

// One Intl call per UTC hour per zone, then pure arithmetic. This keeps a
// month of 15m bars under ~20ms while still following DST transitions.
const offsetCache = new Map()
const zoneFormats = new Map()
function zoneFormat(tz) {
  let formatter = zoneFormats.get(tz)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
    zoneFormats.set(tz, formatter)
  }
  return formatter
}
function offsetAt(ms, tz) {
  const hour = Math.floor(ms / 3600000)
  const key = tz + '|' + hour
  const hit = offsetCache.get(key)
  if (hit !== undefined) return hit
  let offset = 0
  try {
    const parts = zoneFormat(tz).formatToParts(new Date(hour * 3600000))
    const get = (type) => Number((parts.find((part) => part.type === type) || {}).value)
    const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'))
    offset = Math.round((wall - hour * 3600000) / 60000)
  } catch (error) {
    offset = 0
  }
  offsetCache.set(key, offset)
  return offset
}
function clockAt(ms, tz) {
  const offset = offsetAt(ms, tz)
  const local = new Date(ms + offset * 60000)
  return {
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    day: local.toISOString().slice(0, 10),
  }
}

function windowOf(text) {
  const match = String(text).match(/^(\\d{2})(\\d{2})-(\\d{2})(\\d{2})$/)
  if (!match) return null
  return { start: Number(match[1]) * 60 + Number(match[2]), end: Number(match[3]) * 60 + Number(match[4]) }
}

const digits = Math.max(0, Math.min(8, Number(ctx.precision) || 2))
const tickSize = Math.pow(10, -digits)
const count = candles.close.length

for (const spec of specs) {
  if (!spec.show) continue
  const window = windowOf(spec.session)
  if (!window) continue
  let active = null

  function finish(session) {
    if (!session || session.end < session.start) return
    const top = session.top
    const bottom = session.bottom
    if (!(top > bottom)) return
    const average = session.sum / session.bars
    box(session.start, session.end, top, bottom, { color: spec.color, opacity: 0.15 })
    if (showOC) {
      box(
        session.start,
        session.end,
        Math.max(session.open, session.close),
        Math.min(session.open, session.close),
        { color: spec.color, opacity: 0.15 },
      )
      seg(session.start, session.open, session.end, session.open, { color: spec.color, dash: [4, 4] })
      seg(session.start, session.close, session.end, session.close, { color: spec.color, dash: [4, 4] })
    }
    if (showAverage) {
      seg(session.start, average, session.end, average, { color: spec.color, width: 2, dash: [1, 3] })
    }
    const rows = []
    if (showRange) {
      const ticks = (top - bottom) / tickSize
      rows.push('Range: ' + ticks.toLocaleString('en-US', { maximumFractionDigits: 0 }))
    }
    if (showAverage) {
      rows.push('Avg: ' + average.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }))
    }
    if (showNames) rows.push(spec.name)
    if (rows.length) {
      label(session.end, bottom - (rows.length * 13) / 2 - 2, {
        text: rows.join('\\n'),
        color: spec.color,
        align: 'right',
        size: 10,
      })
    }
  }

  for (let i = 0; i < count; i++) {
    const wall = clockAt(candles.time[i], spec.tz)
    const inside = wall.minutes >= window.start && wall.minutes < window.end
    if (inside) {
      if (!active || active.day !== wall.day) {
        finish(active)
        active = {
          start: i,
          end: i,
          day: wall.day,
          top: candles.high[i],
          bottom: candles.low[i],
          open: candles.open[i],
          close: candles.close[i],
          sum: candles.close[i],
          bars: 1,
        }
      } else {
        active.end = i
        active.top = Math.max(active.top, candles.high[i])
        active.bottom = Math.min(active.bottom, candles.low[i])
        active.close = candles.close[i]
        active.sum += candles.close[i]
        active.bars += 1
      }
    } else if (active) {
      finish(active)
      active = null
    }
  }
  finish(active)
}
`
  },
  {
    id: "builtin:liquidity",
    name: "Liquidity Pools [LuxAlgo]",
    short: "LIQ",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })

// Port of LuxAlgo Liquidity Pools. The reference candles, contact counting,
// confirmation delay, zone merging and two-bar mitigation follow the original
// Pine state machine bar by bar.
const cNum = Math.max(2, Math.round(input.number('Zone Contact Amount', 2)))
const gapCount = Math.max(0, Math.round(input.number('Bars Required Between Each Contact', 5)))
const wait = Math.max(0, Math.round(input.number('Confirmation Bars', 10)))
const volTog = input.bool('Display Volume Labels', true)
const bullColor = '#089981'
const bearColor = '#f23645'
const MAX_ZONES = 500

const n = candles.close.length
if (n < 2) return

const cTop = new Array(n)
const cBot = new Array(n)
for (let i = 0; i < n; i++) {
  cTop[i] = Math.max(candles.open[i], candles.close[i])
  cBot[i] = Math.min(candles.open[i], candles.close[i])
}

const snapshot = (i) => ({ h: candles.high[i], t: cTop[i], b: cBot[i], l: candles.low[i], bi: i })
let hst = snapshot(0)
let lst = snapshot(0)
let hCount = 0
let lCount = 0
let lastHWick = 0
let lastLWick = 0
let hiVol = 0
let loVol = 0
let hZn = null
let lZn = null
const bullZones = []
const bearZones = []
let bsHW = 0
let bsLW = 0
let prevHWick = false
let prevLWick = false
let hstT1 = hst.t
let hstT2 = NaN
let lstB1 = lst.b
let lstB2 = NaN
let prevBsHW = 0
let prevBsLW = 0

function compactVolume(value) {
  const abs = Math.abs(value)
  const trim = (text) => text.replace(/\\.0+$/, '').replace(/(\\.\\d\\d)0$/, '$1')
  if (abs >= 1000000000) return trim((value / 1000000000).toFixed(2)) + 'B'
  if (abs >= 1000000) return trim((value / 1000000).toFixed(2)) + 'M'
  if (abs >= 1000) return trim((value / 1000).toFixed(2)) + 'K'
  return String(Math.round(value))
}

function insideVolume(i, top, bottom) {
  const range = candles.high[i] - candles.low[i]
  const volume = candles.volume[i] || 0
  if (!(range > 0)) return volume
  const high = Math.min(candles.high[i], top)
  const low = Math.max(candles.low[i], bottom)
  return Math.max(0, (high - low) / range) * volume
}

function keep(list, zone) {
  list.push(zone)
  if (list.length > MAX_ZONES) list.shift()
}

for (let i = 1; i < n; i++) {
  const high = candles.high[i]
  const low = candles.low[i]
  const close = candles.close[i]
  const top = cTop[i]
  const bot = cBot[i]

  // Adjusting high and low reference candles.
  if (high > hst.h && (top > hst.h || top < hst.t)) {
    if (hCount > 1) {
      lst = snapshot(i)
      loVol = 0
      lCount = 0
    }
    hst = snapshot(i)
    hiVol = 0
    hCount = 1
    lastHWick = i
  }
  if (low < lst.l && (bot < lst.l || bot > lst.b)) {
    if (lCount > 1) {
      hst = snapshot(i)
      hiVol = 0
      hCount = 0
    }
    lst = snapshot(i)
    loVol = 0
    lCount = 1
    lastLWick = i
  }

  const hWick = high > hst.t && top <= hst.t
  const lWick = low < lst.b && bot >= lst.b

  // A contact only counts one bar later, once the reference level has been
  // stable for two bars and enough bars separate it from the previous touch.
  if (i > 1 && prevHWick && hstT1 === hstT2 && prevBsHW > gapCount) {
    hCount += 1
    lastHWick = i - 1
  }
  if (i > 1 && prevLWick && lstB1 === lstB2 && prevBsLW > gapCount) {
    lCount += 1
    lastLWick = i - 1
  }

  bsHW = Math.abs(lastHWick - i)
  bsLW = Math.abs(lastLWick - i)

  if (high > hst.h) hst.h = high
  if (low < lst.l) lst.l = low

  // Trapped volume beyond each reference level.
  const range = high - low
  if (range > 0) {
    hiVol += (Math.max(high - hst.t, 0) / range) * (candles.volume[i] || 0)
    loVol += (Math.max(lst.b - low, 0) / range) * (candles.volume[i] || 0)
  }

  const hwCross = bsHW > wait && prevBsHW <= wait
  const lwCross = bsLW > wait && prevBsLW <= wait

  // Bearish pool (resistance) from repeated high contacts.
  if (hCount >= cNum && hwCross && close < hst.t) {
    const zone = hZn
    const zt = zone ? zone.top : null
    const zb = zone ? zone.bottom : null
    if (zone && hst.bi === zone.left) {
      zone.top = Math.max(hst.h, zt)
      zone.bottom = Math.min(hst.t, zt)
    } else if (zone && hst.h <= zt && hst.t >= zt) {
      zone.right = i
      zone.vol += hiVol
      hZn = null
    } else if (zone && hst.h > zt && hst.t < zt) {
      // Straddling reference: merge the union of both bounds.
      zone.top = Math.max(hst.h, zt)
      zone.bottom = Math.min(hst.t, zb)
      zone.right = i
      zone.vol += hiVol
      hZn = null
    } else {
      hZn = { left: hst.bi, right: i, top: hst.h, bottom: hst.t, vol: hiVol, state: 0, lineEnd: i }
      keep(bearZones, hZn)
    }
  }

  // Bullish pool (support) from repeated low contacts.
  if (lCount >= cNum && lwCross && close > lst.b) {
    const zone = lZn
    const zt = zone ? zone.top : null
    const zb = zone ? zone.bottom : null
    if (zone && lst.bi === zone.left) {
      zone.top = Math.max(lst.b, zt)
      zone.bottom = Math.min(lst.l, zb)
    } else if (zone && lst.b <= zt && lst.l >= zb) {
      zone.right = i
      zone.vol += loVol
      lZn = null
    } else if (
      zone &&
      ((lst.b > zt && lst.l < zt) || (lst.b > zb && lst.l < zb) || (lst.b > zt && lst.l < zb))
    ) {
      zone.top = Math.max(lst.b, zt)
      zone.bottom = Math.min(lst.l, zb)
      zone.right = i
      zone.vol += loVol
      lZn = null
    } else {
      lZn = { left: lst.bi, right: i, top: lst.b, bottom: lst.l, vol: loVol, state: 0, lineEnd: i }
      keep(bullZones, lZn)
    }
  }

  // Live zones keep extending their boundary until price closes through.
  for (let index = bullZones.length - 1; index >= 0; index--) {
    const zone = bullZones[index]
    const zt = Math.max(zone.top, zone.bottom)
    const zb = Math.min(zone.top, zone.bottom)
    if (index === bullZones.length - 1) {
      if (
        (high < zt && high > zb) ||
        (low < zt && low > zb) ||
        (high >= zt && low <= zb)
      ) {
        zone.vol += insideVolume(i, zt, zb)
      }
    }
    if (close < zb) {
      if (zone.state < 0) {
        bullZones.splice(index, 1)
        continue
      }
      zone.state -= 1
    } else {
      zone.state = 0
      zone.lineEnd = i
    }
  }

  for (let index = bearZones.length - 1; index >= 0; index--) {
    const zone = bearZones[index]
    const zt = Math.max(zone.top, zone.bottom)
    const zb = Math.min(zone.top, zone.bottom)
    if (index === bearZones.length - 1) {
      if (
        (high < zt && high > zb) ||
        (low < zt && low > zb) ||
        (high >= zt && low <= zb)
      ) {
        zone.vol += insideVolume(i, zt, zb)
      }
    }
    if (close > zt) {
      if (zone.state < 0) {
        bearZones.splice(index, 1)
        continue
      }
      zone.state -= 1
    } else {
      zone.state = 0
      zone.lineEnd = i
    }
  }

  prevHWick = hWick
  prevLWick = lWick
  hstT2 = hstT1
  lstB2 = lstB1
  hstT1 = hst.t
  lstB1 = lst.b
  prevBsHW = bsHW
  prevBsLW = bsLW
}

function drawZones(zones, color, bull) {
  for (const zone of zones) {
    const top = Math.max(zone.top, zone.bottom)
    const bottom = Math.min(zone.top, zone.bottom)
    // A live pool runs to the current bar (its lineEnd), not just to the last
    // contact bar. Drawing the shaded box to the same edge as its level line
    // keeps the zone attached to the live right edge on every timeframe
    // instead of looking truncated for a different number of bars on each.
    const end = Math.max(zone.right, zone.lineEnd == null ? zone.right : zone.lineEnd)
    box(zone.left, end, top, bottom, {
      color: color,
      opacity: 0.15,
      border: color,
      borderOpacity: 0.75,
      borderWidth: 1,
    })
    // The level line (and its volume label) runs to the current bar until the
    // pool is mitigated.
    const level = bull ? top : bottom
    seg(zone.left, level, end, level, { color: color, width: 1 })
    if (volTog) {
      label(end, level, {
        text: (bull ? '\\n' : '') + compactVolume(zone.vol) + (bull ? '' : '\\n'),
        color: color,
        align: 'right',
        size: 9,
      })
    }
  }
}

drawZones(bullZones, bullColor, true)
drawZones(bearZones, bearColor, false)
`
  },
  {
    id: "builtin:lux-voids",
    name: "Liquidity Voids [LuxAlgo]",
    short: "VOID",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })

const maxVoids = input.number('Max voids', 12)
const extend = input.number('Extend (bars)', 12)
const showLabels = input.bool('Labels', true)
const voidColor = '#7e57c2'

const n = candles.close.length
const top = (i) => Math.max(candles.open[i], candles.close[i])
const bottom = (i) => Math.min(candles.open[i], candles.close[i])
const voids = []

for (let i = 1; i < n; i++) {
  // A void is a pocket the bodies never covered: one-directional displacement.
  if (bottom(i) > top(i - 1)) {
    voids.push({ left: i - 1, right: i, top: bottom(i), bottom: top(i - 1), filled: false })
  } else if (top(i) < bottom(i - 1)) {
    voids.push({ left: i - 1, right: i, top: bottom(i - 1), bottom: top(i), filled: false })
  }
  for (const v of voids) {
    if (v.filled || i <= v.right) continue
    if (candles.low[i] <= v.top && candles.high[i] >= v.bottom) {
      v.filled = true
      v.right = i
    }
  }
  if (voids.length > 240) voids.shift()
}

const live = voids.filter((v) => !v.filled).slice(-Math.max(1, Math.round(maxVoids)))
for (const v of live) {
  const end = Math.min(n - 1, v.right + Math.max(0, Math.round(extend)))
  box(v.left, end, v.top, v.bottom, {
    color: voidColor,
    opacity: 0.12,
    border: voidColor,
    borderOpacity: 0.45,
  })
  if (showLabels) {
    label(end, (v.top + v.bottom) / 2, {
      text: 'VOID',
      color: voidColor,
      align: 'right',
      size: 8,
    })
  }
}
`
  },
  {
    id: "builtin:lux-premium-discount",
    name: "Premium / Discount Zones [LuxAlgo]",
    short: "P/D",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })

const rangeLength = input.number('Range length', 120)
const showOte = input.bool('Show OTE band', true)
const n = candles.close.length
const len = Math.max(10, Math.round(rangeLength))
const from = Math.max(0, n - len)

let hi = -Infinity
let lo = Infinity
for (let i = from; i < n; i++) {
  hi = Math.max(hi, candles.high[i])
  lo = Math.min(lo, candles.low[i])
}

if (Number.isFinite(hi) && Number.isFinite(lo) && hi > lo) {
  const mid = (hi + lo) / 2
  const last = n - 1
  box(from, last, hi, mid, { color: '#ef5350', opacity: 0.05 })
  box(from, last, mid, lo, { color: '#26a69a', opacity: 0.05 })
  seg(from, mid, last, mid, { color: '#787b86', width: 1, dash: [4, 4] })
  label(last, mid, { text: 'EQ', color: '#9aa4b8', align: 'right', size: 9 })
  label(last, hi, { text: 'Premium', color: '#ef5350', align: 'right', size: 8 })
  label(last, lo, { text: 'Discount', color: '#26a69a', align: 'right', size: 8 })

  if (showOte) {
    const span = hi - lo
    const top = lo + span * 0.79
    const bottom = lo + span * 0.62
    box(from, last, top, bottom, {
      color: '#f2c14e',
      opacity: 0.1,
      border: '#f2c14e',
      borderOpacity: 0.5,
    })
    seg(from, top, last, top, { color: '#f2c14e', width: 1, dash: [2, 3] })
    seg(from, bottom, last, bottom, { color: '#f2c14e', width: 1, dash: [2, 3] })
    label(last, top, { text: '0.79', color: '#f2c14e', align: 'right', size: 8 })
    label(last, bottom, { text: '0.62', color: '#f2c14e', align: 'right', size: 8 })
  }
}
`
  },
  {
    id: "builtin:lux-killzones",
    name: "ICT Killzones [LuxAlgo]",
    short: "KZ",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })

// Killzones are intraday windows: a daily bar cannot show an hour range, and
// drawing the 00:00 session on it would be wrong. Skip the study cleanly on
// daily and higher instead of painting a misleading Asia box.
const killzoneInterval = String(ctx.meta && ctx.meta.interval || '')
if (killzoneInterval === '1d' || killzoneInterval === '1wk' || killzoneInterval === '1mo') return

const showAsia = input.bool('Asia 00-04 UTC', true)
const showLondon = input.bool('London 07-10 UTC', true)
const showNyAm = input.bool('New York AM 12-15 UTC', true)
const showNyPm = input.bool('New York PM 17-19 UTC', true)
const showBullets = input.bool('Silver Bullet 10-11, 14-15 UTC', true)
const showLabels = input.bool('Labels', true)

const sessions = [
  { name: 'Asia', from: 0, to: 4, on: showAsia, color: '#5c6bc0' },
  { name: 'London', from: 7, to: 10, on: showLondon, color: '#26a69a' },
  { name: 'NY AM', from: 12, to: 15, on: showNyAm, color: '#ef5350' },
  { name: 'NY PM', from: 17, to: 19, on: showNyPm, color: '#ff9f43' },
]
const bullets = [
  { name: 'Bullet', from: 10, to: 11, color: '#a78bfa' },
  { name: 'Bullet', from: 14, to: 15, color: '#a78bfa' },
]

const n = candles.close.length
const ms = (i) => {
  const t = Number(candles.time[i])
  return t > 100000000000 ? t : t * 1000
}

const active = {}
const drawn = []
for (let i = 0; i < n; i++) {
  const d = new Date(ms(i))
  const hour = d.getUTCHours()
  const day = Math.floor(ms(i) / 86400000)
  const open = []
  for (const s of sessions) if (s.on && hour >= s.from && hour < s.to) open.push(s)
  if (showBullets) for (const b of bullets) if (hour >= b.from && hour < b.to) open.push(b)
  const seen = {}
  for (const s of open) {
    const key = s.name + ':' + s.from + ':' + day
    seen[key] = true
    let zone = active[key]
    if (!zone) {
      zone = {
        name: s.name,
        color: s.color,
        left: i,
        right: i,
        top: candles.high[i],
        bottom: candles.low[i],
      }
      active[key] = zone
      drawn.push(zone)
    } else {
      zone.right = i
      zone.top = Math.max(zone.top, candles.high[i])
      zone.bottom = Math.min(zone.bottom, candles.low[i])
    }
  }
  for (const key in active) if (!seen[key]) delete active[key]
}

for (const zone of drawn) {
  box(zone.left, zone.right, zone.top, zone.bottom, {
    color: zone.color,
    opacity: 0.07,
    border: zone.color,
    borderOpacity: 0.35,
  })
  if (showLabels) {
    label(zone.right, zone.top, {
      text: zone.name,
      color: zone.color,
      align: 'right',
      size: 8,
    })
  }
}
`
  },
  {
    id: "builtin:lux-squeeze",
    name: "Squeeze Momentum [LuxAlgo]",
    short: "SQZ",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 4 })

const length = input.number('BB / KC length', 20)
const bbMult = input.number('BB mult', 2)
const kcMult = input.number('KC mult', 1.5)

const basis = ta.sma(candles.close, length)
const dev = ta.stdev(candles.close, length)
const atr = ta.atr(candles.high, candles.low, candles.close, length)
const upper = ta.highest(candles.high, length)
const lower = ta.lowest(candles.low, length)
const n = candles.close.length

const source = []
const squeeze = []
const released = []
for (let i = 0; i < n; i++) {
  const mid = basis[i] == null || upper[i] == null ? null : (basis[i] + (upper[i] + lower[i]) / 2) / 2
  source.push(mid == null ? null : candles.close[i] - mid)
  const bbUp = basis[i] == null || dev[i] == null ? null : basis[i] + bbMult * dev[i]
  const bbLo = basis[i] == null || dev[i] == null ? null : basis[i] - bbMult * dev[i]
  const kcUp = basis[i] == null || atr[i] == null ? null : basis[i] + kcMult * atr[i]
  const kcLo = basis[i] == null || atr[i] == null ? null : basis[i] - kcMult * atr[i]
  const on = bbUp != null && kcUp != null && bbUp < kcUp && bbLo > kcLo
  squeeze.push(on)
  const was = i > 0 && squeeze[i - 1]
  released.push(was && !on)
}

function linreg(values, len) {
  const out = new Array(values.length).fill(null)
  for (let i = 0; i < values.length; i++) {
    if (i < len - 1) continue
    let sx = 0
    let sy = 0
    let sxy = 0
    let sx2 = 0
    let ok = true
    for (let j = 0; j < len; j++) {
      const y = values[i - len + 1 + j]
      if (y == null || !Number.isFinite(y)) {
        ok = false
        break
      }
      sx += j
      sy += y
      sxy += j * y
      sx2 += j * j
    }
    if (!ok) continue
    const slope = (len * sxy - sx * sy) / (len * sx2 - sx * sx)
    const offset = (sy - slope * sx) / len
    out[i] = offset + slope * (len - 1)
  }
  return out
}

const momentum = linreg(source, length)
histogram(momentum, { title: 'Momentum', colorUp: '#26a69a', colorDown: '#ef5350' })
levels([0])
for (let i = 0; i < n; i++) {
  if (released[i] && momentum[i] != null) {
    marker(i, {
      price: momentum[i],
      text: 'SQZ',
      color: '#f2c14e',
      position: 'above',
    })
  }
}
`
  },
  {
    id: "builtin:lux-wavetrend",
    name: "WaveTrend Oscillator [LuxAlgo]",
    short: "WT",
    pane: "separate",
    code: `indicator({ pane: 'separate', precision: 2 })

const channel = input.number('Channel length', 10)
const average = input.number('Average length', 21)
const n = candles.close.length

const ap = []
for (let i = 0; i < n; i++) ap.push((candles.high[i] + candles.low[i] + candles.close[i]) / 3)
const esa = ta.ema(ap, channel)
const diff = []
for (let i = 0; i < n; i++) diff.push(esa[i] == null ? null : Math.abs(ap[i] - esa[i]))
const d = ta.ema(diff, channel)
const ci = []
for (let i = 0; i < n; i++) {
  if (d[i] == null || d[i] === 0 || esa[i] == null) ci.push(null)
  else ci.push((ap[i] - esa[i]) / (0.015 * d[i]))
}
const wt1 = ta.ema(ci, average)
const wt2 = ta.sma(wt1, 4)

plot(wt1, { title: 'WT 1', color: '#4c9aff', width: 2 })
plot(wt2, { title: 'WT 2', color: '#f2c14e', width: 1.4 })
levels([-60, -50, 50, 60])

// Only the oversold/overbought crosses are signals; every cross would be noise.
for (let i = 1; i < n; i++) {
  if (wt1[i] == null || wt2[i] == null || wt1[i - 1] == null || wt2[i - 1] == null) continue
  const up = wt1[i - 1] <= wt2[i - 1] && wt1[i] > wt2[i]
  const down = wt1[i - 1] >= wt2[i - 1] && wt1[i] < wt2[i]
  if (up && wt1[i] <= -40) marker(i, { price: wt1[i], text: 'buy', color: '#26a69a', position: 'below' })
  if (down && wt1[i] >= 40) marker(i, { price: wt1[i], text: 'sell', color: '#ef5350', position: 'above' })
}
`
  },
  {
    id: "builtin:lux-divergences",
    name: "Divergences (RSI) [LuxAlgo]",
    short: "DIV",
    pane: "overlay",
    allowEmpty: true,
    code: `indicator({ pane: 'overlay' })
${LUX_HELPERS}

const rsiLength = input.number('RSI length', 14)
const pivotLength = input.number('Pivot length', 5)
const showHidden = input.bool('Hidden divergences', false)
const bullCol = '#26a69a'
const bearCol = '#ef5350'

const rsi = ta.rsi(candles.close, rsiLength)
const pivots = luxPivots(pivotLength)

const found = []
function link(a, b, priceA, priceB, color, text, above) {
  found.push({ a: a.index, b: b.index, priceA: priceA, priceB: priceB, color: color, text: text })
}

for (let i = 1; i < pivots.lows.length; i++) {
  const a = pivots.lows[i - 1]
  const b = pivots.lows[i]
  const ra = rsi[a.index]
  const rb = rsi[b.index]
  if (ra == null || rb == null) continue
  if (b.price < a.price && rb > ra) {
    link(a, b, a.price, b.price, bullCol, 'Bull', false)
  } else if (showHidden && b.price > a.price && rb < ra) {
    link(a, b, a.price, b.price, bullCol, 'Hidden', false)
  }
}

for (let i = 1; i < pivots.highs.length; i++) {
  const a = pivots.highs[i - 1]
  const b = pivots.highs[i]
  const ra = rsi[a.index]
  const rb = rsi[b.index]
  if (ra == null || rb == null) continue
  if (b.price > a.price && rb < ra) {
    link(a, b, a.price, b.price, bearCol, 'Bear', true)
  } else if (showHidden && b.price < a.price && rb > ra) {
    link(a, b, a.price, b.price, bearCol, 'Hidden', true)
  }
}

// Recent divergences only: older ones are noise on a 1000-bar chart.
const limit = Math.max(1, Math.round(input.number('Max divergences', 16)))
for (const item of found.slice(-limit)) {
  seg(item.a, item.priceA, item.b, item.priceB, { color: item.color, width: 1.4, dash: [3, 3] })
  label(item.b, item.priceB, { text: item.text, color: item.color, align: 'center', size: 9 })
}
`
  }
];

// src/instruments.ts
var CATALOG = [
  ["XAUUSD", "Gold / U.S. Dollar", "FX", "Commodity"],
  ["EURUSD", "Euro / U.S. Dollar", "FX", "Currency"],
  ["GBPUSD", "British Pound / U.S. Dollar", "FX", "Currency"],
  ["USDJPY", "U.S. Dollar / Japanese Yen", "FX", "Currency"],
  ["AUDUSD", "Australian Dollar / U.S. Dollar", "FX", "Currency"],
  ["USDCAD", "U.S. Dollar / Canadian Dollar", "FX", "Currency"],
  ["USDCHF", "U.S. Dollar / Swiss Franc", "FX", "Currency"],
  ["NZDUSD", "New Zealand Dollar / U.S. Dollar", "FX", "Currency"],
  ["AUDCAD", "Australian Dollar / Canadian Dollar", "FX", "Currency"],
  ["AUDCHF", "Australian Dollar / Swiss Franc", "FX", "Currency"],
  ["AUDJPY", "Australian Dollar / Japanese Yen", "FX", "Currency"],
  ["AUDNZD", "Australian Dollar / New Zealand Dollar", "FX", "Currency"],
  ["CADCHF", "Canadian Dollar / Swiss Franc", "FX", "Currency"],
  ["CADJPY", "Canadian Dollar / Japanese Yen", "FX", "Currency"],
  ["CHFJPY", "Swiss Franc / Japanese Yen", "FX", "Currency"],
  ["EURAUD", "Euro / Australian Dollar", "FX", "Currency"],
  ["EURCAD", "Euro / Canadian Dollar", "FX", "Currency"],
  ["EURCHF", "Euro / Swiss Franc", "FX", "Currency"],
  ["EURGBP", "Euro / British Pound", "FX", "Currency"],
  ["EURNZD", "Euro / New Zealand Dollar", "FX", "Currency"],
  ["GBPAUD", "British Pound / Australian Dollar", "FX", "Currency"],
  ["GBPCAD", "British Pound / Canadian Dollar", "FX", "Currency"],
  ["GBPCHF", "British Pound / Swiss Franc", "FX", "Currency"],
  ["GBPNZD", "British Pound / New Zealand Dollar", "FX", "Currency"],
  ["NZDCAD", "New Zealand Dollar / Canadian Dollar", "FX", "Currency"],
  ["NZDCHF", "New Zealand Dollar / Swiss Franc", "FX", "Currency"],
  ["NZDJPY", "New Zealand Dollar / Japanese Yen", "FX", "Currency"],
  ["USDSGD", "U.S. Dollar / Singapore Dollar", "FX", "Currency"],
  ["USDZAR", "U.S. Dollar / South African Rand", "FX", "Currency"],
  ["USDMXN", "U.S. Dollar / Mexican Peso", "FX", "Currency"],
  ["XAGUSD", "Silver / U.S. Dollar", "FX", "Commodity"],
  ["WTI", "WTI Crude Oil", "NYM", "Commodity"],
  ["UKOIL", "Brent Crude Oil", "ICE", "Commodity"],
  ["NGAS", "Natural Gas", "NYM", "Commodity"],
  ["COPPER", "Copper", "COMEX", "Commodity"],
  ["XAUUSD247", "Gold 24/7", "OTC", "Commodity"],
  ["BTC-USD", "Bitcoin USD", "CCC", "Cryptocurrency"],
  ["ETH-USD", "Ethereum USD", "CCC", "Cryptocurrency"],
  ["SPX", "S&P 500", "SNP", "Index"],
  ["NAS100", "Nasdaq 100", "NASDAQ", "Index"],
  ["US30", "Dow Jones 30", "DJI", "Index"],
  ["GER40", "DAX 40", "XETRA", "Index"],
  ["UK100", "FTSE 100", "LSE", "Index"],
  ["JP225", "Nikkei 225", "TSE", "Index"],
  ["AUS200", "Australia 200", "ASX", "Index"],
  ["HK50", "Hong Kong 50", "HKEX", "Index"],
  ["FRA40", "France 40", "EURONEXT", "Index"],
  ["ESTX50", "Euro Stoxx 50", "EUREX", "Index"],
  ["US2000", "Russell 2000", "NYSE", "Index"],
  ["VIX", "CBOE Volatility Index", "CBOE", "Index"],
  ["SOL-USD", "Solana USD", "CCC", "Cryptocurrency"],
  ["XRP-USD", "XRP USD", "CCC", "Cryptocurrency"],
  ["ADA-USD", "Cardano USD", "CCC", "Cryptocurrency"],
  ["DOGE-USD", "Dogecoin USD", "CCC", "Cryptocurrency"],
  ["LTC-USD", "Litecoin USD", "CCC", "Cryptocurrency"],
  ["BCH-USD", "Bitcoin Cash USD", "CCC", "Cryptocurrency"],
  ["LINK-USD", "Chainlink USD", "CCC", "Cryptocurrency"],
  ["DOT-USD", "Polkadot USD", "CCC", "Cryptocurrency"],
  ["AVAX-USD", "Avalanche USD", "CCC", "Cryptocurrency"],
  ["XLM-USD", "Stellar USD", "CCC", "Cryptocurrency"],
  ["TRX-USD", "TRON USD", "CCC", "Cryptocurrency"],
  ["SHIB-USD", "Shiba Inu USD", "CCC", "Cryptocurrency"],
  ["ATOM-USD", "Cosmos USD", "CCC", "Cryptocurrency"],
  ["AAPL", "Apple Inc.", "NASDAQ", "Equity"],
  ["NVDA", "NVIDIA Corporation", "NASDAQ", "Equity"],
  ["TSLA", "Tesla, Inc.", "NASDAQ", "Equity"]
];
var INSTRUMENTS = CATALOG.map(([symbol, name, exchange, type]) => ({
  symbol,
  name,
  exchange,
  type
}));
var BY_SYMBOL = new Map(INSTRUMENTS.map((item) => [item.symbol, item]));
var POPULAR = [
  "XAUUSD",
  "XAUUSD247",
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "BTC-USD",
  "SPX",
  "AAPL",
  "NVDA"
];
var POPULAR_INSTRUMENTS = POPULAR.map(
  (symbol) => BY_SYMBOL.get(symbol)
).filter(Boolean);
var ALIASES = {
  btcusd: "BTC-USD",
  btc: "BTC-USD",
  ethusd: "ETH-USD",
  eth: "ETH-USD",
  gold247: "XAUUSD247",
  gold: "XAUUSD",
  silver: "XAGUSD",
  nasdaq: "NAS100",
  dax: "GER40",
  dow: "US30",
  sp500: "SPX",
  sandp: "SPX"
};
function lookupInstrument(symbol) {
  if (!symbol) return null;
  return BY_SYMBOL.get(String(symbol).toUpperCase()) || null;
}
function searchInstruments(query) {
  const needle = String(query || "").trim().toLowerCase();
  if (!needle) return POPULAR_INSTRUMENTS.map((item) => ({ ...item }));
  const scored = [];
  INSTRUMENTS.forEach((item, order) => {
    const symbol = item.symbol.toLowerCase();
    const name = item.name.toLowerCase();
    let score = 0;
    if (symbol === needle) score = 0;
    else if (symbol.startsWith(needle)) score = 1;
    else if (name.startsWith(needle)) score = 2;
    else if (symbol.includes(needle)) score = 3;
    else if (name.includes(needle)) score = 4;
    else return;
    scored.push({ item, score, order });
  });
  const alias = ALIASES[needle];
  if (alias && !scored.some((entry) => entry.item.symbol === alias)) {
    const item = BY_SYMBOL.get(alias);
    if (item) scored.push({ item, score: 0, order: -1 });
  }
  scored.sort((a, b) => a.score - b.score || a.order - b.order);
  return scored.slice(0, 12).map((entry) => ({ ...entry.item }));
}

// src/factory.ts
var CURRENCIES = ["USD", "CAD", "EUR", "GBP", "CHF", "JPY", "CNY", "AUD", "NZD"];
var CURRENCY_COLORS = {
  USD: "#ff5c5c",
  CAD: "#ff8a65",
  EUR: "#5b8dff",
  GBP: "#ffb74d",
  CHF: "#ff6b9d",
  JPY: "#b388ff",
  CNY: "#ff5252",
  AUD: "#4dd0e1",
  NZD: "#64b5f6"
};
var RAD = Math.PI / 180;
function impactRank(impact) {
  const value = String(impact || "").toLowerCase();
  if (value === "high") return 3;
  if (value === "medium") return 2;
  if (value === "low") return 1;
  return 0;
}
function pad(value) {
  return String(value).padStart(2, "0");
}
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function timeLabel(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function countdownLabel(timestamp) {
  const minutes = Math.round((timestamp - Date.now()) / 6e4);
  if (minutes <= 0) return "released";
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours}h ${pad(minutes % 60)}m`;
  return `in ${Math.floor(hours / 24)}d ${hours % 24}h`;
}
function initFactory() {
  const modal = document.getElementById("factory-modal");
  if (!modal) return;
  const openButton = document.getElementById("open-factory");
  const closeButton = document.getElementById("close-factory");
  const canvas = document.getElementById("factory-globe");
  const newsList = document.getElementById("factory-news");
  const countLabel = document.getElementById("factory-count");
  const sourceLabel = document.getElementById("factory-source");
  const clockLabel = document.getElementById("factory-clock");
  const ticker = document.getElementById("factory-ticker-track");
  const tip = document.getElementById("factory-globe-tip");
  if (!canvas || !newsList || !ticker) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let events = [];
  let globe = null;
  let open = false;
  let frame = 0;
  let loadedAt = 0;
  let globePromise = null;
  let width = 1;
  let height = 1;
  let dpr = 1;
  let markerHits = [];
  let lastFrame = 0;
  let dotCategory = new Int8Array(0);
  const view = {
    yaw: -0.72,
    pitch: 0.3,
    zoom: 1,
    vx: 0,
    vy: 0,
    dragging: false,
    lastX: 0,
    lastY: 0
  };
  const byCurrency = /* @__PURE__ */ new Map();
  const buckets = [[], [], [], [], []];
  let bucketColor = ["rgba(68, 118, 172, 0.52)", "#93a2b8", "#ffb74d", "#ff5c5c", "#ff2e2e"];
  let bucketSize = [1.15, 1.3, 1.8, 2.2, 2.5];
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(200, Math.floor(rect.width));
    height = Math.max(200, Math.floor(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  async function loadGlobe() {
    if (globe || globePromise) return globePromise;
    globePromise = (async () => {
      try {
        const meta = await fetch("/static/data/globe.json", { cache: "force-cache" }).then((r) => r.json());
        const buffer = await fetch("/static/data/globe.bin", { cache: "force-cache" }).then((r) => r.arrayBuffer());
        const count = Number(meta.count) || 0;
        const lat = new Float32Array(count);
        const lon = new Float32Array(count);
        const ccy = new Int8Array(count);
        const ux = new Float32Array(count);
        const uy = new Float32Array(count);
        const uz = new Float32Array(count);
        const viewData = new DataView(buffer);
        for (let i = 0; i < count; i++) {
          const offset = i * 9;
          const latitude = viewData.getFloat32(offset, true);
          const longitude = viewData.getFloat32(offset + 4, true);
          lat[i] = latitude;
          lon[i] = longitude;
          ccy[i] = viewData.getInt8(offset + 8);
          const la = latitude * RAD;
          const lo = longitude * RAD;
          const cosLa = Math.cos(la);
          ux[i] = cosLa * Math.sin(lo);
          uy[i] = Math.sin(la);
          uz[i] = cosLa * Math.cos(lo);
        }
        globe = { lat, lon, ccy, count, ux, uy, uz };
        rebuildCurrencyIndex();
      } catch {
        globe = null;
      }
    })();
    return globePromise;
  }
  function rebuildCurrencyIndex() {
    byCurrency.clear();
    for (const event of events) {
      if (event.lat == null || event.lon == null) continue;
      const current = byCurrency.get(event.currency);
      if (!current || impactRank(event.impact) > impactRank(current.impact)) {
        byCurrency.set(event.currency, event);
      }
    }
    const count = globe?.count || 0;
    if (dotCategory.length !== count) dotCategory = new Int8Array(count);
    else dotCategory.fill(0);
    if (!globe) return;
    const { ccy } = globe;
    for (let i = 0; i < count; i++) {
      const index = ccy[i];
      if (index < 0) continue;
      const event = byCurrency.get(CURRENCIES[index]);
      if (event) dotCategory[i] = Math.max(1, impactRank(event.impact));
    }
  }
  function impactClass(impact) {
    const value = String(impact || "").toLowerCase();
    return value === "high" ? "high" : value === "medium" ? "medium" : "low";
  }
  function renderNews() {
    rebuildCurrencyIndex();
    if (countLabel) countLabel.textContent = `${events.length} events`;
    newsList.innerHTML = "";
    if (!events.length) {
      const empty = document.createElement("div");
      empty.className = "factory-empty";
      empty.textContent = "No upcoming events in the feed right now. The globe still shows live country data.";
      newsList.appendChild(empty);
      return;
    }
    let currentDay = "";
    for (const event of events.slice(0, 60)) {
      const date = new Date(event.timestamp);
      const day = date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
      if (day !== currentDay) {
        currentDay = day;
        const heading = document.createElement("div");
        heading.className = "factory-day";
        heading.textContent = day;
        newsList.appendChild(heading);
      }
      const row = document.createElement("div");
      row.className = `factory-event ${impactClass(event.impact)}`;
      const time = document.createElement("div");
      time.className = "factory-event-time";
      time.textContent = timeLabel(event.timestamp);
      const currency = document.createElement("div");
      currency.className = "factory-event-ccy";
      currency.textContent = event.currency || "\u2014";
      const body = document.createElement("div");
      body.className = "factory-event-body";
      const title = document.createElement("div");
      title.className = "factory-event-title";
      title.textContent = event.title;
      const meta = document.createElement("div");
      meta.className = "factory-event-meta";
      meta.textContent = `${event.impact || "Event"} \xB7 F ${event.forecast || "\u2014"} \xB7 P ${event.previous || "\u2014"}`;
      const countdown = document.createElement("div");
      countdown.className = "factory-event-countdown";
      countdown.dataset.ts = String(event.timestamp);
      countdown.textContent = countdownLabel(event.timestamp);
      body.append(title, meta, countdown);
      row.append(time, currency, body);
      newsList.appendChild(row);
    }
  }
  function renderTicker() {
    ticker.innerHTML = "";
    const source = events.length ? events.slice(0, 18) : [
      {
        currency: "FACTORY",
        title: "Waiting for the ForexFactory calendar feed",
        timestamp: Date.now(),
        impact: "Low",
        forecast: "\u2014",
        previous: "\u2014"
      }
    ];
    const frag = document.createDocumentFragment();
    for (let pass = 0; pass < 2; pass++) {
      for (const event of source) {
        const item = document.createElement("span");
        item.className = "factory-ticker-item";
        const impact = String(event.impact || "").toLowerCase();
        const impactClass2 = impact === "high" ? "hi" : impact === "medium" ? "md" : "";
        item.innerHTML = `<b>${escapeHtml(event.currency || "\u2014")}</b><span>${escapeHtml(timeLabel(event.timestamp))}</span><span class="${impactClass2}">${escapeHtml(event.impact || "")}</span><span>${escapeHtml(event.title)}</span><span>F ${escapeHtml(event.forecast || "\u2014")} \xB7 P ${escapeHtml(event.previous || "\u2014")}</span>`;
        frag.appendChild(item);
      }
    }
    ticker.appendChild(frag);
  }
  function updateCountdowns() {
    for (const node of newsList.querySelectorAll("[data-ts]")) {
      const stamp = Number(node.dataset.ts);
      if (stamp) node.textContent = countdownLabel(stamp);
    }
  }
  async function loadNews() {
    try {
      const response = await fetch("/api/factory", { cache: "no-store" });
      if (!response.ok) throw new Error("feed");
      const data = await response.json();
      events = (data.events || []).filter((event) => Number.isFinite(Number(event.timestamp)));
      loadedAt = Date.now();
      if (sourceLabel) {
        sourceLabel.textContent = `${data.source || "ForexFactory"} \xB7 ${events.length}`;
      }
      renderNews();
      renderTicker();
    } catch {
      if (!events.length && sourceLabel) sourceLabel.textContent = "Feed unavailable \xB7 retrying";
    }
  }
  function project(lat, lon, cy, sy, radius) {
    const la = lat * RAD;
    const lo = lon * RAD + view.yaw;
    const cosLa = Math.cos(la);
    const x = cosLa * Math.sin(lo);
    const y = Math.sin(la);
    const z = cosLa * Math.cos(lo);
    const y2 = y * cy - z * sy;
    const z2 = y * sy + z * cy;
    return {
      x: width / 2 + x * radius,
      y: height * 0.5 - y2 * radius,
      z: z2
    };
  }
  function draw(timestamp) {
    frame = 0;
    if (!open) return;
    if (timestamp - lastFrame < 24) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastFrame = timestamp;
    if (!view.dragging) {
      view.yaw += 115e-5 + view.vx;
      view.pitch += view.vy;
      view.vx *= 0.94;
      view.vy *= 0.94;
      view.pitch = Math.max(-1.15, Math.min(1.15, view.pitch));
    }
    ctx.clearRect(0, 0, width, height);
    const radius = Math.min(width, height) * 0.37 * view.zoom;
    const cx = width / 2;
    const cy = height * 0.5;
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.35);
    glow.addColorStop(0, "rgba(24, 58, 96, 0.42)");
    glow.addColorStop(0.65, "rgba(15, 31, 52, 0.25)");
    glow.addColorStop(1, "rgba(6, 10, 16, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(66, 126, 180, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    const cosPitch = Math.cos(view.pitch);
    const sinPitch = Math.sin(view.pitch);
    for (const bucket of buckets) bucket.length = 0;
    markerHits = [];
    if (globe) {
      const { ux, uy, uz, count } = globe;
      const cosYaw = Math.cos(view.yaw);
      const sinYaw = Math.sin(view.yaw);
      for (let i = 0; i < count; i++) {
        const x0 = ux[i];
        const y0 = uy[i];
        const z0 = uz[i];
        const x = x0 * cosYaw + z0 * sinYaw;
        const z = z0 * cosYaw - x0 * sinYaw;
        const y2 = y0 * cosPitch - z * sinPitch;
        const z2 = y0 * sinPitch + z * cosPitch;
        if (z2 <= 0.015) continue;
        const category = dotCategory[i] || 0;
        buckets[category].push(cx + x * radius, cy - y2 * radius);
      }
      for (let category = 0; category < buckets.length; category++) {
        const points = buckets[category];
        if (!points.length) continue;
        ctx.fillStyle = bucketColor[category];
        const size = bucketSize[category];
        ctx.beginPath();
        for (let i = 0; i < points.length; i += 2) {
          ctx.rect(points[i], points[i + 1], size, size);
        }
        ctx.fill();
      }
      const pulse = 1 + Math.sin(timestamp / 260) * 0.7;
      for (const [currency, event] of byCurrency) {
        if (event.lat == null || event.lon == null) continue;
        const point = project(event.lat, event.lon, cosPitch, sinPitch, radius);
        if (point.z <= 0) continue;
        const colour = CURRENCY_COLORS[currency] || "#ff5c5c";
        const rank = impactRank(event.impact);
        markerHits.push({ x: point.x, y: point.y, event });
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, (rank >= 3 ? 7 : 5) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(point.x, point.y, rank >= 3 ? 2.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "9px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(210, 220, 238, 0.8)";
        ctx.fillText(currency, point.x + 8, point.y);
      }
    } else {
      ctx.fillStyle = "rgba(140, 153, 176, 0.7)";
      ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Loading Natural Earth dots\u2026", cx, cy);
    }
    frame = requestAnimationFrame(draw);
  }
  function start() {
    resize();
    if (!globe) loadGlobe();
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function showTip(event) {
    if (!tip) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let nearest = null;
    let best = 16;
    for (const marker of markerHits) {
      const distance = Math.hypot(marker.x - x, marker.y - y);
      if (distance < best) {
        best = distance;
        nearest = marker;
      }
    }
    if (!nearest || view.dragging) {
      tip.hidden = true;
      return;
    }
    const item = nearest.event;
    tip.innerHTML = `<strong>${escapeHtml(item.currency)}</strong> \xB7 ${escapeHtml(item.impact)}<br>${escapeHtml(item.title)}<br>${escapeHtml(timeLabel(item.timestamp))} \xB7 ${escapeHtml(countdownLabel(item.timestamp))} \xB7 F ${escapeHtml(item.forecast || "\u2014")} / P ${escapeHtml(item.previous || "\u2014")}`;
    tip.style.left = `${Math.min(x + 16, width - 270)}px`;
    tip.style.top = `${Math.min(y + 14, height - 90)}px`;
    tip.hidden = false;
  }
  canvas.addEventListener("pointerdown", (event) => {
    view.dragging = true;
    view.lastX = event.clientX;
    view.lastY = event.clientY;
    view.vx = 0;
    view.vy = 0;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (view.dragging) {
      const dx = event.clientX - view.lastX;
      const dy = event.clientY - view.lastY;
      view.lastX = event.clientX;
      view.lastY = event.clientY;
      view.yaw += dx * 5e-3;
      view.pitch = Math.max(-1.15, Math.min(1.15, view.pitch + dy * 4e-3));
      view.vx = dx * 35e-5;
      view.vy = dy * 15e-5;
      if (tip) tip.hidden = true;
    } else {
      showTip(event);
    }
  });
  const release = () => {
    view.dragging = false;
    view.vx = Math.max(-0.01, Math.min(0.01, view.vx));
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointerleave", () => {
    release();
    if (tip) tip.hidden = true;
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    view.zoom = Math.max(0.65, Math.min(2.6, view.zoom * Math.exp(-event.deltaY * 12e-4)));
  }, { passive: false });
  function openPanel2() {
    open = true;
    modal.hidden = false;
    document.body.classList.add("factory-open");
    start();
    loadNews();
    loadGlobe();
    resize();
    if (clockLabel) {
      clockLabel.textContent = `${(/* @__PURE__ */ new Date()).toLocaleTimeString("en-GB", { timeZone: "UTC", hour12: false })} UTC`;
    }
  }
  function closePanel() {
    open = false;
    modal.hidden = true;
    document.body.classList.remove("factory-open");
    stop();
    if (tip) tip.hidden = true;
  }
  openButton?.addEventListener("click", openPanel2);
  closeButton?.addEventListener("click", closePanel);
  modal.addEventListener("mousedown", (event) => {
    if (event.target === modal) closePanel();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) closePanel();
  });
  const observer = new ResizeObserver(() => {
    if (open) {
      resize();
      if (globe) {
        if (!frame) frame = requestAnimationFrame(draw);
      }
    }
  });
  observer.observe(canvas);
  setInterval(() => {
    if (!open) return;
    if (clockLabel) {
      clockLabel.textContent = `${(/* @__PURE__ */ new Date()).toLocaleTimeString("en-GB", { timeZone: "UTC", hour12: false })} UTC`;
    }
    updateCountdowns();
    if (Date.now() - loadedAt > 6e4) loadNews();
  }, 1e3);
  window.addEventListener("resize", () => {
    if (open) resize();
  });
}

// src/app.ts
var $ = (id) => document.getElementById(id);
var SNAPSHOT_KEY = "pyview.snapshot.v1";
var CHART_TYPES = /* @__PURE__ */ new Set(["candles", "hollow", "bars", "line", "area", "heikin"]);
var TABS = /* @__PURE__ */ new Set(["summary", "indicators", "watchlist", "alerts", "settings"]);
var DEFAULT_SYMBOL = "XAUUSD";
var DEFAULT_NAME = "Gold / U.S. Dollar";
var CHART_TYPE_LABELS = {
  candles: "Candles",
  hollow: "Hollow candles",
  bars: "OHLC bars",
  line: "Line",
  area: "Area",
  heikin: "Heikin Ashi"
};
var HISTORY_CACHE_LIMIT = 40;
var OVERVIEW_CACHE_TTL = 3e5;
var MAX_DRAWINGS_PER_BUCKET = 400;
var MAX_DRAWING_BUCKETS = 120;
var DRAWING_TYPES = /* @__PURE__ */ new Set([
  "trendline",
  "hline",
  "rect",
  "fib",
  "measure",
  "longpos",
  "shortpos",
  "frvp"
]);
var POSITION_DRAWING_TYPES = /* @__PURE__ */ new Set(["longpos", "shortpos"]);
var DRAWING_KEY_RE = /^[A-Za-z0-9.^=\-]{1,24}\|[A-Za-z0-9*]{1,6}$/;
var RANGE_PREFERENCE = ["6mo", "1mo", "3mo", "1y", "5d", "1d", "2y", "5y", "ytd", "max"];
var RANGE_LABELS = {
  "1d": "1D",
  "5d": "5D",
  "1mo": "1M",
  "3mo": "3M",
  "6mo": "6M",
  ytd: "YTD",
  "1y": "1Y",
  "2y": "2Y",
  "5y": "5Y",
  max: "All"
};
var FALLBACK_INTERVALS = [
  { id: "1m", label: "1m", ranges: ["1d", "5d"] },
  { id: "5m", label: "5m", ranges: ["1d", "5d", "1mo", "3mo"] },
  { id: "15m", label: "15m", ranges: ["1d", "5d", "1mo", "3mo"] },
  { id: "30m", label: "30m", ranges: ["1d", "5d", "1mo", "3mo"] },
  { id: "1h", label: "1h", ranges: ["1d", "5d", "1mo", "3mo"] },
  { id: "1d", label: "1D", ranges: ["1d", "5d", "1mo", "3mo", "6mo", "ytd", "1y", "2y", "5y", "max"] },
  { id: "1wk", label: "1W", ranges: ["3mo", "6mo", "ytd", "1y", "2y", "5y", "max"] },
  { id: "1mo", label: "1M", ranges: ["1y", "2y", "5y", "max"] }
];
var OFFLINE_META_MESSAGE = "Data service unreachable \u2014 the built-in symbol list still works.";
function fallbackMeta() {
  return {
    defaultSymbol: DEFAULT_SYMBOL,
    defaultInterval: "1d",
    defaultRange: "6mo",
    intervals: FALLBACK_INTERVALS.map((spec) => ({
      id: spec.id,
      label: spec.label,
      ranges: spec.ranges.map((id) => ({ id, label: RANGE_LABELS[id] || id }))
    })),
    popular: POPULAR_INSTRUMENTS
  };
}
var SYMBOL_RE = /^[A-Za-z0-9.^=\-]{1,24}$/;
var INTRADAY = /* @__PURE__ */ new Set(["1m", "5m", "15m", "30m", "1h"]);
var MAX_DATA_ROWS = 150;
var DEFAULT_WATCHLIST = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "BTC-USD"];
var VOLUME_INDICATOR_ID = "builtin:volume";
var DEFAULT_SETTINGS = {
  chartType: "candles",
  logScale: false,
  showGrid: true,
  background: "#131722",
  gridColor: "#1e2430",
  upColor: "#089981",
  downColor: "#f23645",
  upBorderColor: "#089981",
  downBorderColor: "#f23645",
  upWickColor: "#089981",
  downWickColor: "#f23645",
  borderVisible: true,
  wickVisible: true,
  lineColor: "#2962ff",
  live: false,
  chartShift: 10,
  panelWidth: 360
};
var PANEL_MIN_WIDTH = 260;
var PANEL_MAX_WIDTH = 720;
var clampPanelWidth = (value) => {
  const fit = Math.max(PANEL_MIN_WIDTH, (typeof window === "undefined" ? 1280 : window.innerWidth) - 420);
  const max = Math.min(PANEL_MAX_WIDTH, fit);
  return Math.min(Math.max(Math.round(Number(value) || 360), PANEL_MIN_WIDTH), max);
};
var clampShift = (value) => Math.min(Math.max(Math.round(Number(value) || 0), 0), 60);
var chart = new Chart($("chart"), $("chart-overlay"));
var state = {
  meta: null,
  symbol: DEFAULT_SYMBOL,
  name: DEFAULT_NAME,
  interval: "1d",
  range: "6mo",
  candles: [],
  dataMeta: null,
  active: [],
  customs: [],
  results: [],
  errors: /* @__PURE__ */ new Map(),
  expanded: /* @__PURE__ */ new Set(),
  tab: "watchlist",
  instrument: { symbol: DEFAULT_SYMBOL, name: DEFAULT_NAME, exchange: "FX", type: "Commodity" },
  settings: { ...DEFAULT_SETTINGS },
  watchlist: [...DEFAULT_WATCHLIST],
  quotes: /* @__PURE__ */ new Map(),
  drawings: {},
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
  statusText: "Connecting\u2026",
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
  legacyShowVolume: false
};
var historyCache = /* @__PURE__ */ new Map();
var overviewCache = /* @__PURE__ */ new Map();
var uid = () => typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
function escapeHtml2(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function fmtNumber(value, digits = chart.precision) {
  if (!Number.isFinite(value)) return "\u2014";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}
function formatCompact2(value) {
  if (!Number.isFinite(value)) return "\u2014";
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return String(Math.round(value));
}
function formatWatchPrice(value) {
  if (!Number.isFinite(value)) return "\u2014";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 5,
    maximumFractionDigits: 5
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
  return state.meta?.intervals.find((item) => item.id === state.interval)?.ranges.find((item) => item.id === state.range)?.label || state.range;
}
var isPositionDrawing = (drawing) => Boolean(drawing) && POSITION_DRAWING_TYPES.has(drawing.type);
function drawingKey() {
  return `${state.symbol}|${state.interval}`;
}
function sharedDrawingKey() {
  return `${state.symbol}|*`;
}
function drawingBucket(key) {
  const bucket = state.drawings[key];
  return Array.isArray(bucket) ? bucket : [];
}
function drawingsForCurrent() {
  const out = [];
  const ids = /* @__PURE__ */ new Set();
  for (const [key, list] of Object.entries(state.drawings)) {
    if (!Array.isArray(list) || key.split("|")[0] !== state.symbol) continue;
    const current = key === drawingKey();
    for (const drawing of list) {
      if (!drawing || ids.has(drawing.id)) continue;
      const position = isPositionDrawing(drawing);
      if (!position && !current) continue;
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
function adoptSharedPositions() {
  const sharedKey = sharedDrawingKey();
  const shared = drawingBucket(sharedKey).slice();
  const ids = new Set(shared.map((drawing) => drawing.id));
  let changed = false;
  for (const key of Object.keys(state.drawings)) {
    if (key === sharedKey || key.split("|")[0] !== state.symbol) continue;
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
var statusPaintedAt = 0;
function renderStatus(force = false) {
  const now = performance.now();
  if (!force && now - statusPaintedAt < 200) return;
  statusPaintedAt = now;
  const draw = state.renderStats ? ` \xB7 draw ${state.renderStats.ms.toFixed(1)} ms` : "";
  $("status").textContent = `${state.statusText}${draw}`;
}
function setStatus(text) {
  state.statusText = text;
  renderStatus(true);
}
function showMessage(text, isError = false) {
  const element = $("chart-message");
  element.hidden = false;
  element.textContent = text;
  element.classList.toggle("error", Boolean(isError));
}
function hideMessage() {
  const element = $("chart-message");
  element.hidden = true;
  element.textContent = "";
  element.classList.remove("error");
}
function setLoading(loading) {
  if (loading) showMessage("Loading chart\u2026");
  else if ($("chart-message").textContent === "Loading chart\u2026") hideMessage();
}
async function fetchJSON(url, { timeout = 2e4 } = {}) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
  try {
    const response = await fetch(url, controller ? { signal: controller.signal } : void 0);
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status})`);
    return payload;
  } catch (error) {
    if (error && error.name === "AbortError") throw new Error("Request timed out");
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
function parseStored(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
var isHexColor = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
function readLocalSnapshot() {
  const snapshot = parseStored(SNAPSHOT_KEY);
  return snapshot && typeof snapshot === "object" ? snapshot : null;
}
var finiteOrNull = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};
function sanitizePoint(point) {
  if (!point || typeof point !== "object") return null;
  const index = finiteOrNull(point.index);
  const price = finiteOrNull(point.price);
  if (index === null || price === null) return null;
  if (Math.abs(index) > 1e6 || Math.abs(price) > 1e12) return null;
  const time = finiteOrNull(point.time);
  const clean = { index, price };
  if (time !== null && Math.abs(time) < 1e15) clean.time = time;
  return clean;
}
function sanitizeDrawing(drawing) {
  if (!drawing || typeof drawing !== "object") return null;
  if (!DRAWING_TYPES.has(drawing.type)) return null;
  const p1 = sanitizePoint(drawing.p1);
  if (!p1) return null;
  const p2 = drawing.p2 ? sanitizePoint(drawing.p2) : null;
  const id = typeof drawing.id === "string" && drawing.id.length <= 80 ? drawing.id : `drawing-${uid()}`;
  const clean = { id, type: drawing.type, p1 };
  if (p2) clean.p2 = p2;
  if (drawing.levels && typeof drawing.levels === "object") {
    const entry = finiteOrNull(drawing.levels.entry);
    const stop = finiteOrNull(drawing.levels.stop);
    const target = finiteOrNull(drawing.levels.target);
    if (entry !== null && stop !== null && target !== null) {
      clean.levels = { entry, stop, target };
    }
  }
  if (drawing.settings && typeof drawing.settings === "object") {
    const settings = {};
    for (const key of [
      "accountSize",
      "riskPercent",
      "lotSize",
      "leverage",
      "qtyPrecision",
      "rows",
      "valueArea"
    ]) {
      const value = finiteOrNull(drawing.settings[key]);
      if (value !== null) settings[key] = value;
    }
    if (typeof drawing.settings.showLevels === "boolean") {
      settings.showLevels = drawing.settings.showLevels;
    }
    if (Object.keys(settings).length) clean.settings = settings;
  }
  return clean;
}
function sanitizeDrawings(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  let buckets = 0;
  for (const [key, list] of Object.entries(raw)) {
    if (!DRAWING_KEY_RE.test(key) || !Array.isArray(list)) continue;
    buckets += 1;
    if (buckets > MAX_DRAWING_BUCKETS) break;
    const clean = [];
    const ids = /* @__PURE__ */ new Set();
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
  if (!snapshot || typeof snapshot !== "object") return false;
  if (typeof snapshot.symbol === "string" && SYMBOL_RE.test(snapshot.symbol)) {
    state.symbol = snapshot.symbol.toUpperCase();
  }
  if (typeof snapshot.name === "string" && snapshot.name) state.name = snapshot.name;
  if (snapshot.instrument && typeof snapshot.instrument === "object") {
    state.instrument = {
      symbol: state.symbol,
      name: snapshot.instrument.name || state.name,
      exchange: snapshot.instrument.exchange || "",
      type: snapshot.instrument.type || ""
    };
  }
  if (state.meta?.intervals.some((item) => item.id === snapshot.interval)) {
    state.interval = snapshot.interval;
  }
  const spec = state.meta?.intervals.find((item) => item.id === state.interval);
  if (spec?.ranges.some((item) => item.id === snapshot.range)) state.range = snapshot.range;
  if (snapshot.settings && typeof snapshot.settings === "object") {
    state.settings = { ...DEFAULT_SETTINGS, ...snapshot.settings };
    if (!CHART_TYPES.has(state.settings.chartType)) state.settings.chartType = "candles";
    for (const key of [
      "background",
      "gridColor",
      "upColor",
      "downColor",
      "upBorderColor",
      "downBorderColor",
      "upWickColor",
      "downWickColor",
      "lineColor"
    ]) {
      if (!isHexColor(state.settings[key])) state.settings[key] = DEFAULT_SETTINGS[key];
    }
    const saved = snapshot.settings;
    if (!Object.prototype.hasOwnProperty.call(saved, "upBorderColor")) {
      state.settings.upBorderColor = state.settings.upColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, "downBorderColor")) {
      state.settings.downBorderColor = state.settings.downColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, "upWickColor")) {
      state.settings.upWickColor = state.settings.upBorderColor;
    }
    if (!Object.prototype.hasOwnProperty.call(saved, "downWickColor")) {
      state.settings.downWickColor = state.settings.downBorderColor;
    }
    const down = state.settings.downColor.replace("#", "");
    const luminance = (0.2126 * parseInt(down.slice(0, 2), 16) + 0.7152 * parseInt(down.slice(2, 4), 16) + 0.0722 * parseInt(down.slice(4, 6), 16)) / 255;
    if (luminance < 0.12 || state.settings.downColor === state.settings.upColor) {
      state.settings.downColor = DEFAULT_SETTINGS.downColor;
    }
    for (const key of ["logScale", "showGrid", "live", "borderVisible", "wickVisible"]) {
      state.settings[key] = Boolean(state.settings[key]);
    }
    state.settings.chartShift = clampShift(state.settings.chartShift);
    state.settings.panelWidth = clampPanelWidth(snapshot.settings.panelWidth);
    if (Object.prototype.hasOwnProperty.call(snapshot.settings, "showVolume")) {
      state.legacyShowVolume = Boolean(snapshot.settings.showVolume);
      delete state.settings.showVolume;
    }
  }
  if (Array.isArray(snapshot.active)) {
    state.active = snapshot.active.filter(
      (item) => item && item.id && typeof item.code === "string" && (item.pane === "overlay" || item.pane === "separate")
    ).map((item) => ({
      ...item,
      hidden: Boolean(item.hidden),
      inputs: item.inputs && typeof item.inputs === "object" ? item.inputs : {}
    }));
  }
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
    state.watchlist = snapshot.watchlist.filter((symbol) => typeof symbol === "string" && SYMBOL_RE.test(symbol)).slice(0, 15);
  }
  if (Array.isArray(snapshot.alerts)) {
    state.alerts = snapshot.alerts.filter((alert) => alert && SYMBOL_RE.test(String(alert.symbol || ""))).map((alert) => ({
      id: alert.id || uid(),
      symbol: String(alert.symbol).toUpperCase(),
      price: Number(alert.price) || 0,
      direction: alert.direction === "below" ? "below" : "above",
      triggered: Boolean(alert.triggered),
      createdAt: Number(alert.createdAt) || Date.now()
    })).slice(0, 30);
  }
  if (Array.isArray(snapshot.customs)) {
    state.customs = snapshot.customs.filter((item) => item && item.id && typeof item.code === "string");
  }
  if (snapshot.drawings && typeof snapshot.drawings === "object" && !Array.isArray(snapshot.drawings)) {
    state.drawings = sanitizeDrawings(snapshot.drawings);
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
    drawings: state.drawings
  };
}
function persistState() {
  const snapshot = collectSnapshot();
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
  }
  clearTimeout(state.serverSaveTimer);
  state.serverSaveTimer = setTimeout(() => {
    fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot)
    }).catch(() => {
    });
  }, 500);
}
var saveWorkspace = persistState;
var saveCustoms = persistState;
var saveDrawings = persistState;
var saveWatchlist = persistState;
async function loadPersistedState() {
  const local = readLocalSnapshot();
  let server = null;
  try {
    server = await fetchJSON("/api/workspace");
  } catch {
    server = null;
  }
  const serverAt = server && Object.keys(server).length ? Number(server.savedAt) || 0 : 0;
  const localAt = local ? Number(local.savedAt) || 0 : 0;
  const chosen = local && localAt > serverAt ? local : serverAt ? server : local;
  if (chosen) applySnapshot(chosen);
  if (chosen && chosen === local && localAt > serverAt) persistState();
  return Boolean(chosen);
}
function historyTtl() {
  return INTRADAY.has(state.interval) ? 15e3 : 6e4;
}
function updateSymbolHeader() {
  $("tv-symbol").textContent = state.symbol;
  $("tv-symbol-sub").textContent = state.name || state.instrument?.name || "";
}
function applyHistory(data, { preserveView = false, fromCache = false } = {}) {
  state.candles = data.candles;
  state.dataMeta = data;
  state.livePrice = null;
  state.livePrevClose = null;
  state.spot = null;
  state.liveBarTime = data.candles.length ? data.candles[data.candles.length - 1][0] : null;
  const setKey = `${state.symbol}|${state.interval}`;
  if (state.chartDrawingKey !== setKey) chart.setDrawings([]);
  chart.setData(
    data.candles,
    {
      ...data,
      intervalLabel: intervalLabel(),
      name: state.name,
      exchange: state.instrument?.exchange || "",
      type: state.instrument?.type || ""
    },
    { preserveView }
  );
  state.chartDrawingKey = setKey;
  chart.setDrawings(drawingsForCurrent());
  adoptSharedPositions();
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  checkAlerts();
  const timing = data.cached || fromCache ? "cache" : `${Math.round(Number(data.fetchMs) || 0)} ms`;
  setStatus(`${data.candles.length} bars \xB7 ${intervalLabel()} \xB7 ${rangeLabel()} \xB7 ${timing}`);
  autoLoadOverview();
}
async function loadData({ silent = false, preserveView = false, force = false } = {}) {
  if (state.replay) endReplay(false);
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
      range: state.range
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
      setStatus("Unable to load data");
    } else {
      setStatus("Refresh failed \xB7 showing cached chart");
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
        exchange: data.exchange || state.instrument.exchange || "",
        type: data.type || state.instrument.type || ""
      };
    }
    updateSymbolHeader();
    renderDetails();
  } catch {
  }
}
function renderQuote() {
  const priceElement = $("quote-price");
  const changeElement = $("quote-change");
  const nameElement = $("quote-name");
  updateSymbolHeader();
  if (!state.candles.length) {
    priceElement.textContent = "\u2014";
    changeElement.textContent = "";
    changeElement.className = "quote-change";
    nameElement.textContent = state.name || state.symbol;
    return;
  }
  const last2 = state.candles[state.candles.length - 1];
  const previous = state.candles[state.candles.length - 2] || last2;
  const price = Number.isFinite(state.livePrice) ? state.livePrice : last2[4];
  const base = Number.isFinite(state.livePrevClose) ? state.livePrevClose : previous[4];
  const change2 = price - base;
  const percent = base ? change2 / base * 100 : 0;
  const sign = change2 >= 0 ? "+" : "";
  priceElement.textContent = fmtNumber(price);
  changeElement.textContent = `${sign}${fmtNumber(change2)} (${sign}${percent.toFixed(2)}%)`;
  changeElement.className = `quote-change ${change2 >= 0 ? "up" : "down"}`;
  nameElement.textContent = [
    state.name || state.symbol,
    state.spot?.feed || state.instrument?.exchange,
    state.instrument?.type
  ].filter(Boolean).join(" \xB7 ");
}
function marketStatus() {
  const spotState = String(state.spot?.marketState || "").toLowerCase();
  if (spotState === "open") return { open: true, label: "Market open \xB7 live spot" };
  if (spotState === "closed") return { open: false, label: "Market closed \xB7 last spot" };
  const type = String(state.instrument?.type || "").toLowerCase();
  const now = /* @__PURE__ */ new Date();
  if (type.includes("crypto")) return { open: true, label: "Market open \xB7 24/7" };
  if (type.includes("stock") || type.includes("equity") || type.includes("etf") || type.includes("index")) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(now);
      const get = (name) => parts.find((part) => part.type === name)?.value || "";
      const weekday = get("weekday");
      const minutes = Number(get("hour")) * 60 + Number(get("minute"));
      const open2 = !["Sat", "Sun"].includes(weekday) && minutes >= 570 && minutes < 960;
      return { open: open2, label: open2 ? "Market open" : "Market closed" };
    } catch {
      return { open: false, label: "Market hours in ET" };
    }
  }
  const day = now.getUTCDay();
  const hour = now.getUTCHours();
  const open = !(day === 6 || day === 5 && hour >= 22 || day === 0 && hour < 22);
  return { open, label: open ? "Market open" : "Market closed" };
}
function performanceFromCandles() {
  if (!state.candles.length) return {};
  const toMs = (value) => value > 1e12 ? value : value * 1e3;
  const points = state.candles.map((candle) => [toMs(candle[0]), candle[4]]);
  const last2 = points[points.length - 1][1];
  const lastMs = points[points.length - 1][0];
  const day = 864e5;
  const baseAt = (cutoff) => {
    let base = null;
    for (const [time, close] of points) {
      if (time <= cutoff) base = close;
      else break;
    }
    return base;
  };
  const change2 = (cutoff) => {
    const base = baseAt(cutoff);
    return base ? (last2 / base - 1) * 100 : null;
  };
  const year = new Date(lastMs).getUTCFullYear();
  return {
    "1W": change2(lastMs - 7 * day),
    "1M": change2(lastMs - 30 * day),
    "3M": change2(lastMs - 91 * day),
    "6M": change2(lastMs - 182 * day),
    YTD: change2(Date.UTC(year, 0, 1)),
    "1Y": change2(lastMs - 365 * day)
  };
}
function fmtPerf(value) {
  if (!Number.isFinite(value)) return "\u2014";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}
function renderDetails() {
  if (!$("detail-symbol")) return;
  const instrument = state.instrument || {};
  const symbol = state.symbol;
  $("detail-symbol").textContent = symbol;
  $("detail-name").textContent = state.name || instrument.name || symbol;
  $("detail-type").textContent = instrument.type || "Instrument";
  $("detail-avatar").textContent = symbol.replace(/[^A-Z0-9]/g, "").slice(0, 3) || symbol.slice(0, 3);
  const status = marketStatus();
  const badge = $("detail-badge");
  badge.textContent = status.label;
  badge.classList.toggle("open", status.open);
  const last2 = state.candles[state.candles.length - 1];
  const previous = state.candles[state.candles.length - 2];
  const overview = state.overview?.symbol === symbol ? state.overview : null;
  const stats = [];
  if (last2) {
    stats.push(["Open", fmtNumber(last2[1])]);
    stats.push(["High", fmtNumber(last2[2])]);
    stats.push(["Low", fmtNumber(last2[3])]);
    stats.push([
      "Prev close",
      Number.isFinite(state.livePrevClose) ? fmtNumber(state.livePrevClose) : overview ? fmtNumber(overview.previousClose) : previous ? fmtNumber(previous[4]) : "\u2014"
    ]);
    stats.push(["Volume", formatCompact2(last2[5])]);
  }
  if (overview) {
    stats.push(["52 wk high", fmtNumber(overview.high52)]);
    stats.push(["52 wk low", fmtNumber(overview.low52)]);
    stats.push(["Avg vol 30D", formatCompact2(overview.avgVolume30)]);
  }
  $("detail-stats").innerHTML = stats.map(
    ([label, value]) => `<div class="tv-stat"><span>${escapeHtml2(label)}</span><span>${escapeHtml2(value)}</span></div>`
  ).join("");
  const performance2 = overview?.performance || performanceFromCandles();
  const performanceOrder = ["1W", "1M", "3M", "6M", "YTD", "1Y"];
  $("detail-performance").innerHTML = performanceOrder.map((label) => [label, performance2[label]]).map(([label, value]) => {
    const dir = Number.isFinite(value) ? value >= 0 ? "up" : "down" : "";
    return `<div class="tv-perf-item ${dir}"><b>${escapeHtml2(label)}</b><span>${fmtPerf(value)}</span></div>`;
  }).join("");
  const summary = state.lastSummary;
  if (summary) {
    const bias = summary.bias || "neutral";
    $("detail-technicals").innerHTML = `
      <div class="tv-signal-note">${summary.buys} buy \xB7 ${summary.sells} sell \xB7 ${summary.neutrals} neutral</div>
      <span class="tv-tech-chip ${bias}">${escapeHtml2(summary.label)}</span>
      <button class="tv-tech-link" type="button" data-tech-tab="summary">More</button>`;
  } else {
    $("detail-technicals").innerHTML = '<span class="tv-tech-empty">Load data to run technicals.</span>';
  }
}
function updateClock() {
  const timezone = state.dataMeta?.timezone || "UTC";
  let time = "\u2014";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(/* @__PURE__ */ new Date());
    const get = (name) => parts.find((part) => part.type === name)?.value || "";
    time = `${get("hour")}:${get("minute")}:${get("second")}`;
  } catch {
    time = (/* @__PURE__ */ new Date()).toISOString().slice(11, 19);
  }
  $("tv-clock").textContent = time;
  $("tv-tz").textContent = timezone.split("/").pop().replace(/_/g, " ");
}
function renderAlerts() {
  const list = $("alert-list");
  if (!list) return;
  list.innerHTML = "";
  if (!state.alerts.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No alerts yet. Create one with the Alert button.";
    list.appendChild(empty);
    return;
  }
  for (const alert of state.alerts) {
    const row = document.createElement("li");
    row.className = `alert-row${alert.triggered ? " triggered" : ""}`;
    const main = document.createElement("div");
    main.className = "alert-row-main";
    const title = document.createElement("strong");
    title.textContent = `${alert.symbol} ${alert.direction === "above" ? "\u2265" : "\u2264"} ${fmtNumber(alert.price)}`;
    const meta = document.createElement("span");
    meta.textContent = alert.triggered ? "Triggered" : "Watching for a cross while this page is open";
    main.append(title, meta);
    const stateChip = document.createElement("span");
    stateChip.className = `alert-state${alert.triggered ? " on" : ""}`;
    stateChip.textContent = alert.triggered ? "Done" : "Live";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn";
    remove.title = "Delete alert";
    remove.textContent = "\xD7";
    remove.addEventListener("click", () => {
      state.alerts = state.alerts.filter((item) => item.id !== alert.id);
      saveWorkspace();
      renderAlerts();
    });
    row.append(main, stateChip, remove);
    list.appendChild(row);
  }
}
function openAlertModal() {
  const overlay = $("alert-modal");
  overlay.hidden = false;
  $("alert-symbol").textContent = state.symbol;
  const last2 = state.candles[state.candles.length - 1];
  $("alert-price").value = last2 ? Number(last2[4].toFixed(chart.precision)) : "";
  $("alert-price").focus();
  $("alert-price").select();
}
function closeAlertModal() {
  $("alert-modal").hidden = true;
}
function createAlert() {
  const price = Number($("alert-price").value);
  if (!Number.isFinite(price) || price <= 0) {
    $("alert-price").focus();
    return;
  }
  state.alerts.unshift({
    id: uid(),
    symbol: state.symbol,
    price,
    direction: $("alert-direction").value === "below" ? "below" : "above",
    triggered: false,
    createdAt: Date.now()
  });
  state.alerts = state.alerts.slice(0, 30);
  saveWorkspace();
  closeAlertModal();
  renderAlerts();
  selectTab("alerts");
  try {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
  } catch {
  }
}
function checkAlerts() {
  const last2 = state.candles[state.candles.length - 1];
  if (!last2) return;
  const price = last2[4];
  let fired = null;
  for (const alert of state.alerts) {
    if (alert.symbol !== state.symbol || alert.triggered) continue;
    const hit = alert.direction === "above" ? price >= alert.price : price <= alert.price;
    if (hit) {
      alert.triggered = true;
      fired = fired || alert;
    }
  }
  if (!fired) return;
  saveWorkspace();
  renderAlerts();
  const text = `Alert: ${fired.symbol} ${fired.direction === "above" ? "crossed above" : "crossed below"} ${fmtNumber(fired.price)}`;
  showMessage(text);
  setTimeout(() => {
    if ($("chart-message").textContent === text) hideMessage();
  }, 6e3);
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("PyView alert", { body: text });
    }
  } catch {
  }
}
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
      exchange: state.instrument?.exchange || "",
      type: state.instrument?.type || ""
    },
    { preserveView: false }
  );
  chart.setDrawings(drawingsForCurrent());
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  $("replay-label").textContent = `Replay ${replay.index + 1}/${replay.full.length}`;
  $("replay-play").textContent = replay.playing ? "\u23F8" : "\u25B6";
  setStatus(`Replay \xB7 ${intervalLabel()} \xB7 ${replay.index + 1}/${replay.full.length} bars`);
}
function startReplay() {
  if (state.candles.length < 30) {
    showMessage("Load more bars before starting a replay.");
    return;
  }
  state.replay = {
    full: state.candles.slice(),
    meta: state.dataMeta,
    index: Math.max(20, Math.floor(state.candles.length * 0.55)),
    playing: false,
    timer: null
  };
  $("replay-bar").hidden = false;
  applyReplayFrame();
}
function endReplay(restore = true) {
  const replay = state.replay;
  if (!replay) return;
  clearInterval(replay.timer);
  state.replay = null;
  $("replay-bar").hidden = true;
  $("replay-btn").classList.remove("active");
  if (!restore) return;
  state.candles = replay.full;
  state.dataMeta = replay.meta;
  chart.setData(
    replay.full,
    {
      ...replay.meta,
      intervalLabel: intervalLabel(),
      name: state.name,
      exchange: state.instrument?.exchange || "",
      type: state.instrument?.type || ""
    },
    { preserveView: false }
  );
  chart.setDrawings(drawingsForCurrent());
  recomputeIndicators();
  renderQuote();
  renderSummary();
  renderDataTable();
  renderDetails();
  setStatus(`${replay.full.length} bars \xB7 ${intervalLabel()} \xB7 ${rangeLabel()}`);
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
function updateHistoryButtons() {
  $("undo-btn").disabled = !state.undoStack.length;
  $("redo-btn").disabled = !state.redoStack.length;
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
function renderIntervals() {
  const container = $("interval-buttons");
  container.innerHTML = "";
  for (const interval of state.meta?.intervals || []) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `seg${interval.id === state.interval ? " active" : ""}`;
    button.textContent = interval.label;
    button.addEventListener("click", () => selectInterval(interval.id));
    container.appendChild(button);
  }
  $("interval-label").textContent = intervalLabel();
  syncChartTypeUi();
}
function syncChartTypeUi() {
  $("charttype-label").textContent = CHART_TYPE_LABELS[state.settings.chartType] || "Candles";
  for (const button of document.querySelectorAll("#charttype-menu [data-charttype]")) {
    button.classList.toggle("active", button.dataset.charttype === state.settings.chartType);
  }
}
function renderRanges() {
  const spec = state.meta?.intervals.find((item) => item.id === state.interval);
  const container = $("range-buttons");
  container.innerHTML = "";
  for (const range of spec?.ranges || []) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `seg${range.id === state.range ? " active" : ""}`;
    button.textContent = range.label;
    button.addEventListener("click", () => selectRange(range.id));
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
  $("interval-menu").hidden = true;
  if (state.interval === id) return;
  const spec = state.meta?.intervals.find((item) => item.id === id);
  if (!spec) return;
  if (state.replay) endReplay(false);
  state.interval = id;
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
function createVolumeIndicator() {
  const definition = BUILTIN_INDICATORS.find((item) => item.id === VOLUME_INDICATOR_ID);
  return {
    id: VOLUME_INDICATOR_ID,
    sourceId: VOLUME_INDICATOR_ID,
    name: definition?.name || "Volume",
    pane: definition?.pane || "separate",
    code: definition?.code || "",
    allowEmpty: true,
    inputs: {},
    hidden: false
  };
}
function recomputeIndicators() {
  state.errors = /* @__PURE__ */ new Map();
  state.results = [];
  const volume = state.active.find((item) => item.id === VOLUME_INDICATOR_ID);
  chart.setVolumeVisible(Boolean(volume && !volume.hidden));
  if (!state.candles.length) {
    chart.setIndicators([]);
    renderActiveList();
    return;
  }
  const data = candleColumns(state.candles);
  const visible = [];
  for (const definition of state.active) {
    if (definition.id === VOLUME_INDICATOR_ID) continue;
    const source = BUILTIN_INDICATORS.find(
      (item) => item.id === (definition.sourceId || definition.id)
    );
    const result = runIndicator(
      { ...definition, allowEmpty: definition.allowEmpty ?? source?.allowEmpty },
      data,
      definition.inputs || {},
      { meta: state.dataMeta || {}, precision: chart.precision }
    );
    result.id = definition.id;
    state.results.push(result);
    if (!result.ok) {
      state.errors.set(definition.id, result.error);
      continue;
    }
    if (!definition.hidden) visible.push(result);
  }
  chart.setIndicators(visible);
  renderActiveList();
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
    hidden: false
  });
  saveWorkspace();
  recomputeIndicators();
  renderLibrary();
  selectTab("indicators");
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
function setIndicatorInput(id, label, value, type = "number") {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  definition.inputs = definition.inputs || {};
  if (type === "bool") definition.inputs[label] = Boolean(value);
  else if (type === "string") definition.inputs[label] = String(value);
  else if (value === "" || !Number.isFinite(Number(value))) delete definition.inputs[label];
  else definition.inputs[label] = Number(value);
  saveWorkspace();
  recomputeIndicators();
}
var indicatorModalId = null;
function indicatorInputSchema(id) {
  const result = state.results.find((item) => item.id === id);
  if (result?.ok && result.inputs?.length) return result.inputs;
  const definition = state.active.find((item) => item.id === id);
  if (!definition || !state.candles.length) return [];
  const probe = runIndicator(
    { ...definition, allowEmpty: true },
    candleColumns(state.candles),
    definition.inputs || {},
    { meta: state.dataMeta || {}, precision: chart.precision }
  );
  return probe.ok ? probe.inputs : [];
}
function renderIndicatorModal() {
  const body = $("indicator-modal-body");
  body.innerHTML = "";
  const definition = state.active.find((item) => item.id === indicatorModalId);
  if (!definition) return;
  $("indicator-modal-title").textContent = definition.name;
  const schema = indicatorInputSchema(definition.id);
  if (!schema.length) {
    const note = document.createElement("p");
    note.className = "panel-note";
    note.textContent = "This indicator has no editable inputs.";
    body.appendChild(note);
    return;
  }
  const grid = document.createElement("div");
  grid.className = "indicator-modal-grid";
  for (const field of schema) {
    const row = document.createElement("label");
    row.className = "indicator-modal-field";
    const caption = document.createElement("span");
    caption.textContent = field.label;
    const stored = definition.inputs?.[field.label];
    if (field.type === "bool") {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(stored ?? field.default);
      input.addEventListener("change", () => {
        setIndicatorInput(definition.id, field.label, input.checked, "bool");
        renderIndicatorModal();
      });
      row.classList.add("switch-row");
      row.append(caption, input);
    } else {
      const input = document.createElement("input");
      input.type = field.type === "string" ? "text" : "number";
      if (input.type === "number") input.step = "any";
      input.value = stored ?? field.default ?? "";
      const commit = () => {
        setIndicatorInput(definition.id, field.label, input.value, field.type);
        renderIndicatorModal();
      };
      input.addEventListener("change", commit);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") commit();
      });
      row.append(caption, input);
    }
    grid.appendChild(row);
  }
  body.appendChild(grid);
  const hint = document.createElement("p");
  hint.className = "panel-note";
  hint.textContent = "Changes apply to the chart immediately and are saved with the workspace.";
  body.appendChild(hint);
}
function openIndicatorSettings(id) {
  const definition = state.active.find((item) => item.id === id);
  if (!definition) return;
  indicatorModalId = id;
  $("indicator-modal-visible").checked = !definition.hidden;
  renderIndicatorModal();
  $("indicator-modal").hidden = false;
}
function closeIndicatorSettings() {
  indicatorModalId = null;
  $("indicator-modal").hidden = true;
}
var drawingModalId = null;
var POSITION_LEVEL_FIELDS = [
  { key: "entry", label: "Entry price" },
  { key: "target", label: "Profit level" },
  { key: "stop", label: "Stop level" }
];
var POSITION_SETTING_FIELDS = [
  { key: "accountSize", label: "Account size", digits: 2 },
  { key: "riskPercent", label: "Risk %", digits: 2 },
  { key: "lotSize", label: "Lot size", digits: 4 },
  { key: "leverage", label: "Leverage", digits: 2 },
  { key: "qtyPrecision", label: "QTY precision", digits: 0 }
];
function drawingLabel(drawing) {
  if (!drawing) return "Object";
  if (drawing.type === "longpos") return "Long position";
  if (drawing.type === "shortpos") return "Short position";
  if (drawing.type === "frvp") return "Fixed range volume profile";
  if (drawing.type === "hline") return "Horizontal line";
  if (drawing.type === "trendline") return "Trend line";
  if (drawing.type === "rect") return "Rectangle";
  if (drawing.type === "fib") return "Fib retracement";
  if (drawing.type === "measure") return "Measure";
  return "Drawing";
}
function renderDrawingModal() {
  const body = $("drawing-modal-body");
  const drawing = drawingModalId ? chart.getDrawing(drawingModalId) : null;
  body.innerHTML = "";
  if (!drawing) return;
  $("drawing-modal-title").textContent = drawingLabel(drawing);
  const isPosition = drawing.type === "longpos" || drawing.type === "shortpos";
  const levels = isPosition ? chart.positionLevels(drawing) : null;
  const settings = isPosition ? chart.positionSettings(drawing) : null;
  const grid = document.createElement("div");
  grid.className = "indicator-modal-grid";
  const commit = (patch) => {
    chart.updateDrawing(drawing.id, patch);
    renderDrawingModal();
  };
  const addField = (label, value, step, onCommit) => {
    const row = document.createElement("label");
    row.className = "indicator-modal-field";
    const caption = document.createElement("span");
    caption.textContent = label;
    const input = document.createElement("input");
    input.type = "number";
    input.step = step;
    input.value = value;
    input.addEventListener("change", () => onCommit(input.value));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") onCommit(input.value);
    });
    row.append(caption, input);
    grid.appendChild(row);
  };
  if (isPosition && levels && settings) {
    const digits = Number.isFinite(chart.precision) ? chart.precision : 5;
    for (const field of POSITION_LEVEL_FIELDS) {
      const value = levels[field.key];
      addField(
        field.label,
        Number.isFinite(value) ? value.toFixed(digits) : "",
        "any",
        (next) => commit({ levels: { [field.key]: Number(next) } })
      );
    }
    for (const field of POSITION_SETTING_FIELDS) {
      addField(
        field.label,
        String(settings[field.key] ?? ""),
        String(1 / 10 ** field.digits),
        (value) => commit({ settings: { [field.key]: Number(value) } })
      );
    }
    const metrics = chart.positionMetrics(drawing);
    if (metrics) {
      const note = document.createElement("p");
      note.className = "panel-note";
      note.textContent = `Qty ${metrics.qty.toFixed(metrics.settings.qtyPrecision)} \xB7 risk/reward 1:${metrics.rr.toFixed(2)} \xB7 target ${metrics.pnlAt(metrics.levels.target) >= 0 ? "+" : ""}${metrics.pnlAt(metrics.levels.target).toFixed(2)}`;
      body.appendChild(grid);
      body.appendChild(note);
      return;
    }
  }
  if (drawing.type === "frvp") {
    const settings2 = { rows: 24, valueArea: 70, showLevels: true, ...drawing.settings || {} };
    addField(
      "Rows",
      String(settings2.rows),
      "1",
      (next) => commit({ settings: { rows: Math.max(4, Math.min(200, Number(next) || 24)) } })
    );
    addField(
      "Value area %",
      String(settings2.valueArea),
      "1",
      (next) => commit({ settings: { valueArea: Math.max(10, Math.min(95, Number(next) || 70)) } })
    );
    const row = document.createElement("label");
    row.className = "indicator-modal-field switch-row";
    const caption = document.createElement("span");
    caption.textContent = "Show VAH / VAL / POC";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = settings2.showLevels !== false;
    input.addEventListener("change", () => commit({ settings: { showLevels: input.checked } }));
    row.append(caption, input);
    grid.appendChild(row);
    body.appendChild(grid);
    const profile = chart.volumeProfile(drawing);
    if (profile) {
      const note = document.createElement("p");
      note.className = "panel-note";
      note.textContent = `POC ${profile.pocPrice.toFixed(chart.precision)} \xB7 VAH ${profile.vah.toFixed(chart.precision)} \xB7 VAL ${profile.val.toFixed(chart.precision)}`;
      body.appendChild(note);
    }
    const frvpHint = document.createElement("p");
    frvpHint.className = "panel-note";
    frvpHint.textContent = "Drag the left or right edge on the chart to change the profiled range; drag the body to move it.";
    body.appendChild(frvpHint);
    return;
  }
  body.appendChild(grid);
  const hint = document.createElement("p");
  hint.className = "panel-note";
  hint.textContent = isPosition ? "Drag the levels on the chart, or type exact prices here." : "Drag the handles on the chart to reshape this drawing.";
  body.appendChild(hint);
}
function openDrawingSettings(id) {
  const drawing = chart.getDrawing(id);
  if (!drawing) return;
  drawingModalId = id;
  renderDrawingModal();
  $("drawing-modal").hidden = false;
}
function closeDrawingSettings() {
  drawingModalId = null;
  $("drawing-modal").hidden = true;
}
function renderActiveList() {
  const list = $("active-list");
  const hiddenCount = state.active.filter((item) => item.hidden).length;
  $("active-count").textContent = `${state.active.length}${hiddenCount ? ` (${hiddenCount} hidden)` : ""}`;
  list.innerHTML = "";
  if (!state.active.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No indicators yet. Add one from the library.";
    list.appendChild(empty);
    return;
  }
  for (const definition of state.active) {
    const result = state.results.find((item2) => item2.id === definition.id);
    const error = state.errors.get(definition.id);
    const expanded = state.expanded.has(definition.id);
    const item = document.createElement("li");
    item.className = `active-item${error ? " error" : ""}`;
    const row = document.createElement("div");
    row.className = "active-row";
    const main = document.createElement("div");
    main.className = "list-main";
    const name = document.createElement("span");
    name.className = "list-name";
    name.textContent = definition.name;
    const meta = document.createElement("span");
    meta.className = "list-meta";
    if (error) {
      meta.textContent = error;
      meta.style.color = "#ff8f8c";
    } else {
      meta.textContent = `${definition.pane === "separate" ? "Separate pane" : "Price overlay"}${definition.hidden ? " \xB7 hidden" : ""}`;
    }
    main.append(name, meta);
    main.addEventListener("click", () => {
      if (state.expanded.has(definition.id)) state.expanded.delete(definition.id);
      else state.expanded.add(definition.id);
      renderActiveList();
    });
    const controls = document.createElement("div");
    controls.className = "active-controls";
    const visibility = document.createElement("button");
    visibility.type = "button";
    visibility.className = `icon-btn tiny${definition.hidden ? "" : " active"}`;
    visibility.title = definition.hidden ? "Show indicator" : "Hide indicator";
    visibility.textContent = definition.hidden ? "\u25CB" : "\u25C9";
    visibility.addEventListener("click", () => toggleIndicator(definition.id));
    const settings = document.createElement("button");
    settings.type = "button";
    settings.className = `icon-btn tiny${expanded ? " active" : ""}`;
    settings.title = "Indicator settings";
    settings.textContent = expanded ? "\u25BE" : "\u25B8";
    settings.addEventListener("click", () => {
      if (state.expanded.has(definition.id)) state.expanded.delete(definition.id);
      else state.expanded.add(definition.id);
      renderActiveList();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn tiny";
    remove.title = "Remove indicator";
    remove.textContent = "\xD7";
    remove.addEventListener("click", () => removeIndicator(definition.id));
    controls.append(visibility, settings, remove);
    row.append(main, controls);
    item.appendChild(row);
    if (expanded) {
      const grid = document.createElement("div");
      grid.className = "active-settings";
      const inputs = result?.ok ? result.inputs : [];
      if (!inputs.length) {
        const note = document.createElement("div");
        note.className = "active-empty-settings";
        note.textContent = "This script has no editable inputs.";
        grid.appendChild(note);
      } else {
        for (const schema of inputs) {
          const label = document.createElement("label");
          label.className = "indicator-input";
          const caption = document.createElement("span");
          caption.textContent = schema.label;
          const stored = definition.inputs?.[schema.label];
          if (schema.type === "bool") {
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = Boolean(stored ?? schema.default);
            input.addEventListener(
              "change",
              () => setIndicatorInput(definition.id, schema.label, input.checked, "bool")
            );
            caption.prepend(input);
            label.appendChild(caption);
          } else if (schema.type === "string") {
            const input = document.createElement("input");
            input.type = "text";
            input.value = stored ?? schema.default ?? "";
            input.addEventListener(
              "change",
              () => setIndicatorInput(definition.id, schema.label, input.value, "string")
            );
            label.append(caption, input);
          } else {
            const input = document.createElement("input");
            input.type = "number";
            input.step = "any";
            input.value = stored ?? schema.default ?? "";
            input.addEventListener(
              "change",
              () => setIndicatorInput(definition.id, schema.label, input.value)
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
function libraryEntries() {
  return [
    ...BUILTIN_INDICATORS.map((item) => ({ ...item, custom: false })),
    ...state.customs.map((item) => ({ ...item, custom: true }))
  ];
}
function renderLibrary() {
  const list = $("library-list");
  list.innerHTML = "";
  for (const entry of libraryEntries()) {
    const active = state.active.some((item2) => item2.id === entry.id);
    const item = document.createElement("li");
    item.className = "list-item";
    const main = document.createElement("div");
    main.className = "list-main";
    const name = document.createElement("span");
    name.className = "list-name";
    name.textContent = entry.name;
    const meta = document.createElement("span");
    meta.className = "list-meta";
    meta.textContent = `${entry.custom ? "Custom script" : "Built-in"} \xB7 ${entry.pane === "separate" ? "separate pane" : "on price"}`;
    main.append(name, meta);
    const actions = document.createElement("div");
    actions.className = "list-actions";
    if (entry.custom) {
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "btn small ghost";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => openEditor(entry));
      actions.appendChild(edit);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-btn";
      remove.title = "Delete script";
      remove.textContent = "\xD7";
      remove.addEventListener("click", () => deleteCustom(entry));
      actions.appendChild(remove);
    }
    const add2 = document.createElement("button");
    add2.type = "button";
    add2.className = "btn small";
    add2.textContent = active ? "Added" : "Add";
    add2.disabled = active;
    add2.addEventListener("click", () => addIndicator(entry));
    actions.appendChild(add2);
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
function updateEditorHighlight() {
  const code = $("indicator-code").value;
  $("code-highlight").innerHTML = highlightCode(code) || " ";
  const lineCount = code.split("\n").length;
  const numbers = [];
  for (let i = 1; i <= lineCount; i++) numbers.push(i);
  $("line-numbers").textContent = numbers.join("\n");
  syncEditorScroll();
}
function syncEditorScroll() {
  const input = $("indicator-code");
  const highlight = $("code-highlight");
  highlight.scrollTop = input.scrollTop;
  highlight.scrollLeft = input.scrollLeft;
  $("line-numbers").scrollTop = input.scrollTop;
}
var TOKEN_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|true|false|null|new|throw|typeof|of|in|break|continue)\b)|(\b(?:candles|ta|input|plot|area|histogram|levels|hline|indicator|marker)\b)|(\b(?:sma|ema|wma|rma|rsi|stdev|bbands|macd|atr|adx|obv|highest|lowest|donchian|supertrend|vwap|stochastic|roc|change|crossover|crossunder|add|subtract|multiply|scale|last)\b)/g;
function highlightCode(code) {
  let html = "";
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match;
  while (match = TOKEN_RE.exec(code)) {
    html += escapeHtml2(code.slice(lastIndex, match.index));
    const kind = match[1] ? "tok-com" : match[2] ? "tok-str" : match[3] ? "tok-num" : match[4] ? "tok-kw" : match[5] ? "tok-api" : "tok-fn";
    html += `<span class="${kind}">${escapeHtml2(match[0])}</span>`;
    lastIndex = match.index + match[0].length;
  }
  html += escapeHtml2(code.slice(lastIndex));
  return html;
}
function openEditor(definition = null) {
  state.editingId = definition?.id ?? null;
  $("editor").classList.add("open");
  $("editor-title").textContent = definition ? "Edit script" : "New script";
  $("indicator-name").value = definition?.name ?? "My indicator";
  $("indicator-pane").value = definition?.pane === "separate" ? "separate" : "overlay";
  $("indicator-code").value = definition?.code ?? INDICATOR_TEMPLATE;
  $("editor-error").hidden = true;
  updateEditorHighlight();
  $("editor").scrollIntoView({ block: "nearest" });
}
function closeEditor() {
  state.editingId = null;
  $("editor").classList.remove("open");
  $("editor-error").hidden = true;
}
function editorDefinition() {
  return {
    id: state.editingId || `custom:${uid()}`,
    name: ($("indicator-name").value || "Untitled indicator").trim(),
    pane: $("indicator-pane").value === "separate" ? "separate" : "overlay",
    code: $("indicator-code").value,
    inputs: {}
  };
}
function showEditorError(message) {
  const element = $("editor-error");
  element.hidden = false;
  element.textContent = message;
}
function applyEditor(saveToLibrary) {
  if (!state.candles.length) {
    showEditorError("Load chart data before running an indicator.");
    return;
  }
  const definition = editorDefinition();
  const result = runIndicator(definition, candleColumns(state.candles), definition.inputs || {}, {
    meta: state.dataMeta || {},
    precision: chart.precision
  });
  if (!result.ok) {
    showEditorError(result.error);
    return;
  }
  $("editor-error").hidden = true;
  if (saveToLibrary) {
    const existing = state.customs.find((item) => item.id === definition.id);
    const payload = {
      id: definition.id,
      name: definition.name,
      pane: definition.pane,
      code: definition.code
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
    hidden: state.active[index]?.hidden || false
  };
  if (index >= 0) state.active[index] = entry;
  else state.active.push(entry);
  saveWorkspace();
  recomputeIndicators();
  renderLibrary();
  setStatus(`Applied "${definition.name}"`);
}
function insertSnippet(text) {
  const input = $("indicator-code");
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const before = input.value.slice(0, start);
  const after = input.value.slice(end);
  const prefix = before && !before.endsWith("\n") ? "\n" : "";
  input.value = `${before}${prefix}${text}${after}`;
  const cursor = start + prefix.length + text.length;
  input.selectionStart = input.selectionEnd = cursor;
  input.focus();
  updateEditorHighlight();
}
var SNIPPETS = {
  input: "const length = input.number('Length', 14)\n",
  plot: "plot(ta.sma(candles.close, 20), { title: 'SMA 20', color: '#f2c14e', width: 2 })\n",
  histogram: "histogram(ta.macd(candles.close).histogram, { title: 'Histogram' })\n",
  levels: "levels([30, 70])\n",
  marker: "marker(candles.close.length - 1, { text: 'signal', color: '#26a69a', position: 'below' })\n"
};
var SEARCH_GROUPS = {
  currency: "FOREX",
  forex: "FOREX",
  commodity: "COMMODITIES",
  futures: "COMMODITIES",
  index: "INDICES",
  cryptocurrency: "CRYPTO",
  crypto: "CRYPTO",
  equity: "STOCKS",
  etf: "STOCKS"
};
var GROUP_ORDER = ["FOREX", "COMMODITIES", "INDICES", "CRYPTO", "STOCKS", "OTHER"];
function groupFor(result) {
  return SEARCH_GROUPS[String(result.type || "").toLowerCase()] || "OTHER";
}
function openSearch() {
  const overlay = $("search-overlay");
  overlay.hidden = false;
  const input = $("symbol-input");
  input.value = "";
  input.focus();
  showPopular();
}
function closeSearch() {
  $("search-overlay").hidden = true;
  hideResults();
}
function setupSearch() {
  const input = $("symbol-input");
  const box = $("search-results");
  input.addEventListener("input", () => {
    clearTimeout(state.searchTimer);
    const query = input.value.trim();
    if (!query) {
      showPopular();
      return;
    }
    state.searchTimer = setTimeout(() => runSearch(query), 160);
  });
  input.addEventListener("focus", () => {
    if (!input.value.trim()) showPopular();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!state.searchResults.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      state.searchIndex = (state.searchIndex + delta + state.searchResults.length) % state.searchResults.length;
      highlightSearchItem();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!input.value.trim() && state.searchIndex < 0) return;
      const selected = pickEnterResult();
      if (selected) chooseSymbol(selected);
      else submitTypedSymbol();
    } else if (event.key === "Escape") {
      closeSearch();
    }
  });
  $("search-overlay").addEventListener("mousedown", (event) => {
    if (event.target === $("search-overlay")) closeSearch();
  });
  box.addEventListener("mousedown", (event) => {
    const item = event.target.closest(".search-item");
    if (!item) return;
    event.preventDefault();
    const result = state.searchResults[Number(item.dataset.index)];
    if (result) chooseSymbol(result);
  });
}
function pickEnterResult() {
  if (state.searchIndex >= 0) return state.searchResults[state.searchIndex];
  const typed = $("symbol-input").value.trim().toUpperCase();
  if (!typed) return state.searchResults[0];
  const exact = state.searchResults.find((result) => {
    const symbol = String(result.symbol || "").toUpperCase();
    return symbol === typed || symbol === `${typed}=X` || symbol.replace(/=X$/, "") === typed;
  });
  return exact || state.searchResults[0];
}
function showPopular() {
  state.searchToken += 1;
  state.searchResults = POPULAR_INSTRUMENTS.map((item) => ({ ...item }));
  state.searchIndex = -1;
  renderSearchResults(state.searchResults, "Popular symbols");
}
async function runSearch(query) {
  const local = searchInstruments(query);
  const token = ++state.searchToken;
  state.searchResults = local;
  state.searchIndex = -1;
  renderSearchResults(local, `No matches for \u201C${query}\u201D`);
  try {
    const payload = await fetchJSON(`/api/search?q=${encodeURIComponent(query)}`);
    if (token !== state.searchToken || $("symbol-input").value.trim() !== query) return;
    const merged = [...local];
    const seen = new Set(local.map((item) => item.symbol));
    for (const result of payload.results || []) {
      if (!result || !result.symbol || seen.has(String(result.symbol).toUpperCase())) continue;
      seen.add(String(result.symbol).toUpperCase());
      merged.push(result);
    }
    state.searchResults = merged;
    state.searchIndex = -1;
    renderSearchResults(merged, `No matches for \u201C${query}\u201D`);
  } catch {
  }
}
function renderSearchResults(results, emptyText) {
  const box = $("search-results");
  box.innerHTML = "";
  if (!results.length) {
    const empty = document.createElement("div");
    empty.className = "search-empty";
    empty.textContent = emptyText;
    box.appendChild(empty);
    box.hidden = false;
    return;
  }
  const groups = /* @__PURE__ */ new Map();
  results.forEach((result, index) => {
    const group = groupFor(result);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ result, index });
  });
  const typed = $("symbol-input").value.trim();
  const ordered = GROUP_ORDER.filter((name) => groups.has(name));
  if (typed) {
    const firstIndex = (name) => Math.min(...groups.get(name).map((entry) => entry.index));
    ordered.sort((a, b) => firstIndex(a) - firstIndex(b));
  }
  for (const name of ordered) {
    const entries = groups.get(name);
    const header = document.createElement("div");
    header.className = "search-group";
    header.textContent = name;
    box.appendChild(header);
    for (const { result, index } of entries) {
      const item = document.createElement("div");
      item.className = "search-item";
      item.dataset.index = String(index);
      const symbol = document.createElement("span");
      symbol.className = "search-symbol";
      symbol.textContent = result.symbol;
      if (String(result.symbol).toUpperCase() === state.symbol) symbol.textContent = `${result.symbol} \u2713`;
      const label = document.createElement("span");
      label.className = "search-name";
      label.textContent = result.name || "";
      const exchange = document.createElement("span");
      exchange.className = "search-exchange";
      exchange.textContent = result.exchange || "";
      if (result.type) {
        const type = document.createElement("span");
        type.className = "search-type";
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
  const items = [...document.querySelectorAll(".search-item")];
  items.forEach((item, index) => {
    item.classList.toggle("active", index === state.searchIndex);
    if (index === state.searchIndex) item.scrollIntoView({ block: "nearest" });
  });
}
function hideResults() {
  $("search-results").hidden = true;
  state.searchResults = [];
  state.searchIndex = -1;
}
function submitTypedSymbol() {
  const typed = $("symbol-input").value.trim().toUpperCase();
  if (!SYMBOL_RE.test(typed)) {
    showMessage("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.", true);
    return;
  }
  chooseSymbol({ symbol: typed, name: typed });
}
function chooseSymbol(result) {
  if (!result || !result.symbol) return;
  const symbol = String(result.symbol).toUpperCase();
  if (!SYMBOL_RE.test(symbol)) {
    showMessage("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.", true);
    return;
  }
  if (state.replay) endReplay(false);
  state.symbol = symbol;
  state.name = result.name || state.symbol;
  state.instrument = {
    symbol: state.symbol,
    name: state.name,
    exchange: result.exchange || "",
    type: result.type || ""
  };
  state.overview = null;
  state.spot = null;
  $("symbol-input").value = state.symbol;
  closeSearch();
  updateSymbolHeader();
  saveWorkspace();
  setupLive();
  loadData();
}
function selectTab(tab) {
  state.tab = tab;
  for (const button of document.querySelectorAll(".tab")) {
    button.classList.toggle("active", button.dataset.tab === tab);
  }
  for (const pane of document.querySelectorAll(".tab-pane")) {
    pane.classList.toggle("active", pane.dataset.pane === tab);
  }
  if (tab === "watchlist") {
    renderWatchlist();
    fetchQuotes();
  }
  if (tab === "summary") renderSummary();
  if (tab === "alerts") renderAlerts();
  saveWorkspace();
}
function computeSummary() {
  if (!state.candles.length) return null;
  const data = candleColumns(state.candles);
  const close = data.close;
  const price = lastValue(close);
  const rsiValue = lastValue(rsi(close, 14));
  const macdResult = macd(close, 12, 26, 9);
  const macdLine = lastValue(macdResult.line);
  const macdSignal = lastValue(macdResult.signal);
  const stochResult = stochastic(data.high, data.low, close, 14, 3, 3);
  const stochValue = lastValue(stochResult.k);
  const ema20 = lastValue(ema(close, 20));
  const sma20 = lastValue(sma(close, 20));
  const sma50 = lastValue(sma(close, 50));
  const sma200 = lastValue(sma(close, 200));
  const adxResult = adx(data.high, data.low, close, 14);
  const adxValue = lastValue(adxResult.adx);
  const plusDI = lastValue(adxResult.plusDI);
  const minusDI = lastValue(adxResult.minusDI);
  const atrValue = lastValue(atr(data.high, data.low, close, 14));
  const rows = [];
  const addRow = (label2, value, signal) => rows.push({ label: label2, value, signal });
  const aboveSignal = (reference) => reference == null || price == null ? "neutral" : price > reference ? "buy" : "sell";
  addRow("RSI (14)", rsiValue == null ? "\u2014" : rsiValue.toFixed(2), rsiValue == null ? "neutral" : rsiValue < 30 ? "buy" : rsiValue > 70 ? "sell" : "neutral");
  addRow("Stochastic %K", stochValue == null ? "\u2014" : stochValue.toFixed(2), stochValue == null ? "neutral" : stochValue < 20 ? "buy" : stochValue > 80 ? "sell" : "neutral");
  addRow("MACD", macdLine == null ? "\u2014" : macdLine.toFixed(3), macdLine == null || macdSignal == null ? "neutral" : macdLine > macdSignal ? "buy" : "sell");
  addRow("EMA (20)", ema20 == null ? "\u2014" : fmtNumber(ema20), aboveSignal(ema20));
  addRow("SMA (20)", sma20 == null ? "\u2014" : fmtNumber(sma20), aboveSignal(sma20));
  addRow("SMA (50)", sma50 == null ? "\u2014" : fmtNumber(sma50), aboveSignal(sma50));
  addRow("SMA (200)", sma200 == null ? "\u2014" : fmtNumber(sma200), aboveSignal(sma200));
  addRow("ADX (14)", adxValue == null ? "\u2014" : adxValue.toFixed(2), adxValue == null || plusDI == null || minusDI == null ? "neutral" : adxValue >= 25 ? plusDI > minusDI ? "buy" : "sell" : "neutral");
  const buys = rows.filter((row) => row.signal === "buy").length;
  const sells = rows.filter((row) => row.signal === "sell").length;
  const neutrals = rows.length - buys - sells;
  const score = buys - sells;
  let label = "Neutral";
  let bias = "neutral";
  if (score >= 4) {
    label = "Strong buy";
    bias = "buy";
  } else if (score >= 2) {
    label = "Buy";
    bias = "buy";
  } else if (score <= -4) {
    label = "Strong sell";
    bias = "sell";
  } else if (score <= -2) {
    label = "Sell";
    bias = "sell";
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
  const changePct = first ? (price - first) / first * 100 : 0;
  return {
    rows,
    buys,
    sells,
    neutrals,
    score,
    label,
    bias,
    stats: {
      "Period change": `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`,
      "Period high": fmtNumber(high),
      "Period low": fmtNumber(low),
      "Average volume": formatCompact2(volumeSum / Math.max(1, state.candles.length)),
      "ATR (14)": atrValue == null ? "\u2014" : `${fmtNumber(atrValue)} (${(atrValue / price * 100).toFixed(2)}%)`,
      Bars: String(state.candles.length),
      Timezone: state.dataMeta?.timezone || "\u2014",
      Interval: `${intervalLabel()} \xB7 ${rangeLabel()}`
    }
  };
}
function renderSummary() {
  const summary = computeSummary();
  state.lastSummary = summary;
  const rowsElement = $("summary-rows");
  const statsElement = $("stats-grid");
  const gauge = document.querySelector(".gauge");
  if (!summary) {
    $("summary-score").textContent = "\u2014";
    $("summary-signal").textContent = "Waiting for data\u2026";
    $("summary-detail").textContent = "Load a symbol to run the analysis.";
    gauge.className = "gauge";
    rowsElement.innerHTML = "";
    statsElement.innerHTML = "";
    return;
  }
  $("summary-score").textContent = summary.score > 0 ? `+${summary.score}` : String(summary.score);
  $("summary-signal").textContent = summary.label;
  $("summary-detail").textContent = `${summary.buys} buy \xB7 ${summary.sells} sell \xB7 ${summary.neutrals} neutral`;
  gauge.className = `gauge ${summary.bias}`;
  rowsElement.innerHTML = summary.rows.map(
    (row) => `<div class="summary-row">
        <span>${escapeHtml2(row.label)}</span>
        <span class="val">${escapeHtml2(row.value)}</span>
        <span class="signal-chip ${row.signal}">${row.signal}</span>
      </div>`
  ).join("");
  statsElement.innerHTML = Object.entries(summary.stats).map(
    ([label, value]) => `<div class="stat"><dt>${escapeHtml2(label)}</dt><dd>${escapeHtml2(value)}</dd></div>`
  ).join("");
}
function renderDataTable() {
  const body = $("data-body");
  const count = $("data-count");
  if (!body || !count) return;
  if (!state.candles.length) {
    body.innerHTML = "";
    count.textContent = "0";
    $("data-note").textContent = "No bars loaded.";
    return;
  }
  const useTime = INTRADAY.has(state.interval);
  const rows = state.candles.slice(-MAX_DATA_ROWS).reverse();
  const html = rows.map(([time, open, high, low, close, volume]) => {
    const label = chart.formatCached(useTime ? "full" : "dayYear", time);
    return `<tr>
        <td>${escapeHtml2(label)}</td>
        <td>${fmtNumber(open)}</td>
        <td>${fmtNumber(high)}</td>
        <td>${fmtNumber(low)}</td>
        <td class="${close >= open ? "up-text" : "down-text"}">${fmtNumber(close)}</td>
        <td>${formatCompact2(volume)}</td>
      </tr>`;
  }).join("");
  body.innerHTML = html;
  count.textContent = String(state.candles.length);
  $("data-note").textContent = `Latest ${rows.length} of ${state.candles.length} bars \xB7 ${state.dataMeta?.timezone || ""}`;
}
function exportCsv() {
  if (!state.candles.length) return;
  const lines = ["time_utc,open,high,low,close,volume"];
  for (const [time, open, high, low, close, volume] of state.candles) {
    lines.push(`${new Date(time).toISOString()},${open},${high},${low},${close},${volume}`);
  }
  downloadBlob(lines.join("\n"), `${state.symbol}-${state.interval}.csv`, "text/csv;charset=utf-8");
}
var watchDragSymbol = null;
function renderWatchlist() {
  const list = $("watchlist-list");
  list.innerHTML = "";
  if (!state.watchlist.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Add symbols to follow their quotes.";
    list.appendChild(empty);
    return;
  }
  for (const symbol of state.watchlist) {
    const quote = state.quotes.get(symbol);
    const item = document.createElement("li");
    item.className = "list-item watchlist-row";
    item.title = `Load ${symbol}`;
    item.draggable = true;
    item.addEventListener("dragstart", (event) => {
      watchDragSymbol = symbol;
      item.classList.add("dragging");
      event.dataTransfer?.setData("text/plain", symbol);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    });
    item.addEventListener("dragend", () => {
      watchDragSymbol = null;
      item.classList.remove("dragging");
      for (const row of list.querySelectorAll(".drop-before, .drop-after")) {
        row.classList.remove("drop-before", "drop-after");
      }
    });
    item.addEventListener("dragover", (event) => {
      if (!watchDragSymbol || watchDragSymbol === symbol) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      const rect = item.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      item.classList.toggle("drop-after", after);
      item.classList.toggle("drop-before", !after);
    });
    item.addEventListener("dragleave", () => item.classList.remove("drop-before", "drop-after"));
    item.addEventListener("drop", (event) => {
      event.preventDefault();
      item.classList.remove("drop-before", "drop-after");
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
    const main = document.createElement("div");
    main.className = "list-main";
    const head = document.createElement("div");
    head.className = "watch-head";
    const name = document.createElement("span");
    name.className = "watch-symbol";
    name.textContent = symbol;
    head.appendChild(name);
    const meta = document.createElement("span");
    meta.className = "list-meta";
    meta.textContent = symbol === state.symbol ? "On chart" : "";
    main.append(head, meta);
    const price = document.createElement("span");
    price.className = "watch-price";
    price.textContent = quote ? formatWatchPrice(quote.price) : "\u2014";
    const change2 = document.createElement("span");
    change2.className = `watch-change ${quote ? quote.change >= 0 ? "up" : "down" : ""}`;
    change2.textContent = quote ? `${quote.change >= 0 ? "+" : ""}${quote.changePct.toFixed(2)}%` : "";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn tiny";
    remove.title = "Remove from watchlist";
    remove.textContent = "\xD7";
    remove.addEventListener("click", (event) => {
      event.stopPropagation();
      state.watchlist = state.watchlist.filter((item2) => item2 !== symbol);
      saveWatchlist();
      renderWatchlist();
    });
    if (!quote) {
      main.title = "Quote pending";
    }
    item.append(main, price, change2, remove);
    item.addEventListener("click", () => {
      chooseSymbol(lookupInstrument(symbol) || { symbol, name: symbol });
    });
    list.appendChild(item);
  }
}
async function fetchQuotes() {
  const symbols = state.watchlist.slice(0, 15);
  if (!symbols.length) return;
  try {
    const payload = await fetchJSON(`/api/quotes?symbols=${encodeURIComponent(symbols.join(","))}`);
    for (const quote of payload.results || []) state.quotes.set(quote.symbol, quote);
    renderWatchlist();
  } catch {
  }
}
function addWatchSymbol() {
  const input = $("watchlist-input");
  const symbol = input.value.trim().toUpperCase();
  if (!SYMBOL_RE.test(symbol)) return;
  if (!state.watchlist.includes(symbol)) {
    state.watchlist.push(symbol);
    saveWatchlist();
  }
  input.value = "";
  renderWatchlist();
  fetchQuotes();
}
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
    lineColor: state.settings.lineColor
  };
}
function syncSettingsUi() {
  $("set-chart-type").value = state.settings.chartType;
  $("set-background").value = state.settings.background;
  $("set-grid-color").value = state.settings.gridColor;
  $("set-up-color").value = state.settings.upColor;
  $("set-down-color").value = state.settings.downColor;
  $("set-up-border-color").value = state.settings.upBorderColor;
  $("set-down-border-color").value = state.settings.downBorderColor;
  $("set-up-wick-color").value = state.settings.upWickColor;
  $("set-down-wick-color").value = state.settings.downWickColor;
  $("set-border-visible").checked = state.settings.borderVisible;
  $("set-wick-visible").checked = state.settings.wickVisible;
  $("set-line-color").value = state.settings.lineColor;
  $("set-grid").checked = state.settings.showGrid;
  $("set-log").checked = state.settings.logScale;
  $("set-live").checked = state.settings.live;
  $("set-chart-shift").value = String(state.settings.chartShift);
  $("live-toggle").classList.toggle("on", state.settings.live);
}
function updateSetting(key, value) {
  state.settings[key] = value;
  chart.setOptions(chartOptionsFromSettings());
  if (key === "chartShift") chart.setChartShift(value);
  if (key === "live") setupLive();
  syncSettingsUi();
  syncChartTypeUi();
  saveWorkspace();
}
function mergeLiveBars(bars) {
  if (!Array.isArray(bars) || !bars.length) return false;
  const rows = state.candles;
  let changed = false;
  for (const row of bars) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const last2 = rows.length - 1;
    if (last2 >= 0 && row[0] === rows[last2][0]) {
      rows[last2] = row;
      changed = true;
    } else if (last2 < 0 || row[0] > rows[last2][0]) {
      rows.push(row);
      changed = true;
    } else {
      for (let i = Math.max(0, last2 - 24); i <= last2; i++) {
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
  const closed = String(tick.marketState || "").toLowerCase() === "closed" || tick.stale;
  if (closed) return "spot \xB7 market closed";
  const age = Number(tick.ageMs);
  if (!Number.isFinite(age) || age < 1500) return "spot \xB7 live";
  return `spot \xB7 ${(age / 1e3).toFixed(1)}s`;
}
function renderSpotStatus(tick) {
  setStatus(
    `${state.candles.length} bars \xB7 ${intervalLabel()} \xB7 ${rangeLabel()} \xB7 ${spotStatusLabel(tick)}`
  );
  const status = $("status");
  status.title = [tick.feed, tick.source, tick.bid ? `bid ${tick.bid}` : "", tick.ask ? `ask ${tick.ask}` : ""].filter(Boolean).join(" \xB7 ");
}
function syncLatestCandle(price, timestamp) {
  const last2 = state.candles[state.candles.length - 1];
  if (!last2) return;
  const time = Number(timestamp);
  if (Number.isFinite(time) && time < last2[0]) return;
  last2[4] = price;
  last2[2] = Math.max(last2[2], price);
  last2[3] = Math.min(last2[3], price);
}
function applySpotTick(tick) {
  if (!tick || state.replay) return;
  if (String(tick.symbol).toUpperCase() !== state.symbol) return;
  const price = Number(tick.price);
  if (!Number.isFinite(price)) return;
  state.spot = tick;
  state.livePrice = price;
  syncLatestCandle(price, tick.timestamp);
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
  if (typeof EventSource === "undefined") return;
  const symbol = state.symbol;
  const source = new EventSource(`/api/stream?symbol=${encodeURIComponent(symbol)}`);
  state.spotStream = source;
  source.onmessage = (event) => {
    if (state.spotStream !== source) return;
    try {
      applySpotTick(JSON.parse(event.data));
    } catch {
    }
  };
  source.addEventListener("unsupported", () => {
    source.close();
    if (state.spotStream === source) state.spotStream = null;
  });
}
function applyLiveTick(data) {
  if (!data || String(data.symbol).toUpperCase() !== state.symbol) return;
  const bars = data.liveInterval === state.interval ? data.bars || [] : [];
  const changed = mergeLiveBars(bars);
  const price = Number(data.price);
  const streamNewer = state.spot && data.spot && Number(state.spot.timestamp) > Number(data.spot.timestamp);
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
    syncLatestCandle(state.livePrice, state.spot.timestamp);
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
      `${state.candles.length} bars \xB7 ${intervalLabel()} \xB7 ${rangeLabel()} \xB7 live ${age < 1500 ? "now" : `${(age / 1e3).toFixed(1)}s`}`
    );
  }
}
async function pollLive() {
  if (state.liveInFlight || state.replay || !state.settings.live) return;
  state.liveInFlight = true;
  const symbol = state.symbol;
  try {
    const data = await fetchJSON(
      `/api/live?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(state.interval)}`
    );
    if (state.symbol === symbol) applyLiveTick(data);
    if (Date.now() - state.lastRefreshAt > 6e4) {
      state.lastRefreshAt = Date.now();
      loadData({ silent: true, preserveView: true });
    }
  } catch {
  } finally {
    state.liveInFlight = false;
  }
}
function setupLive() {
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }
  $("live-toggle").classList.toggle("on", state.settings.live);
  $("set-live").checked = state.settings.live;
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
function setupTools() {
  for (const button of document.querySelectorAll("#draw-tools .tool[data-tool]")) {
    button.addEventListener("click", () => chart.setTool(button.dataset.tool));
  }
  $("clear-drawings").addEventListener("click", () => chart.clearDrawings());
  $("settings-clear-drawings").addEventListener("click", () => chart.clearDrawings());
}
function setActiveToolButton(tool) {
  for (const button of document.querySelectorAll("#draw-tools .tool[data-tool]")) {
    button.classList.toggle("active", button.dataset.tool === tool);
  }
}
function openPanel(tab) {
  document.body.classList.add("panel-open");
  if (tab) selectTab(tab);
}
function applyPanelWidth(width) {
  const next = clampPanelWidth(width);
  state.settings.panelWidth = next;
  document.documentElement.style.setProperty("--panel-width", `${next}px`);
  return next;
}
function setupPanel() {
  if (window.matchMedia("(max-width: 720px)").matches) {
    document.body.classList.remove("panel-open");
  }
  $("toggle-panel").addEventListener("click", () => {
    document.body.classList.toggle("panel-open");
  });
  const resizer = $("panel-resizer");
  if (resizer) {
    let drag = null;
    resizer.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      drag = { startX: event.clientX, startWidth: state.settings.panelWidth || 360 };
      resizer.classList.add("dragging");
      resizer.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    resizer.addEventListener("pointermove", (event) => {
      if (!drag) return;
      applyPanelWidth(drag.startWidth - (event.clientX - drag.startX));
    });
    const stop = (event) => {
      if (!drag) return;
      drag = null;
      resizer.classList.remove("dragging");
      try {
        resizer.releasePointerCapture?.(event.pointerId);
      } catch {
      }
      saveWorkspace();
    };
    resizer.addEventListener("pointerup", stop);
    resizer.addEventListener("pointercancel", stop);
    resizer.addEventListener("dblclick", () => {
      applyPanelWidth(360);
      saveWorkspace();
    });
    window.addEventListener("resize", () => applyPanelWidth(state.settings.panelWidth));
  }
  $("close-panel").addEventListener("click", () => {
    document.body.classList.remove("panel-open");
  });
  $("open-search").addEventListener("click", openSearch);
  $("quick-search").addEventListener("click", openSearch);
  $("open-indicators").addEventListener("click", () => openPanel("indicators"));
  $("open-settings").addEventListener("click", () => openPanel("settings"));
  $("open-alert").addEventListener("click", openAlertModal);
  $("new-alert").addEventListener("click", openAlertModal);
  $("close-alert").addEventListener("click", closeAlertModal);
  $("create-alert").addEventListener("click", createAlert);
  $("alert-modal").addEventListener("mousedown", (event) => {
    if (event.target === $("alert-modal")) closeAlertModal();
  });
  $("close-indicator-modal").addEventListener("click", closeIndicatorSettings);
  $("indicator-modal-done").addEventListener("click", closeIndicatorSettings);
  $("indicator-modal-remove").addEventListener("click", () => {
    const id = indicatorModalId;
    closeIndicatorSettings();
    if (id) removeIndicator(id);
  });
  $("indicator-modal-visible").addEventListener("change", (event) => {
    const definition = state.active.find((item) => item.id === indicatorModalId);
    if (!definition) return;
    definition.hidden = !event.target.checked;
    saveWorkspace();
    recomputeIndicators();
  });
  $("indicator-modal").addEventListener("mousedown", (event) => {
    if (event.target === $("indicator-modal")) closeIndicatorSettings();
  });
  $("close-drawing-modal").addEventListener("click", closeDrawingSettings);
  $("drawing-modal-done").addEventListener("click", closeDrawingSettings);
  $("drawing-modal-remove").addEventListener("click", () => {
    const id = drawingModalId;
    closeDrawingSettings();
    if (id) chart.removeDrawing(id);
  });
  $("drawing-modal").addEventListener("mousedown", (event) => {
    if (event.target === $("drawing-modal")) closeDrawingSettings();
  });
  $("interval-btn").addEventListener("click", (event) => {
    event.stopPropagation();
    $("charttype-menu").hidden = true;
    $("interval-menu").hidden = !$("interval-menu").hidden;
  });
  $("charttype-btn").addEventListener("click", (event) => {
    event.stopPropagation();
    $("interval-menu").hidden = true;
    $("charttype-menu").hidden = !$("charttype-menu").hidden;
  });
  for (const button of document.querySelectorAll("#charttype-menu [data-charttype]")) {
    button.addEventListener("click", () => {
      updateSetting("chartType", button.dataset.charttype);
      $("charttype-menu").hidden = true;
      syncChartTypeUi();
    });
  }
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".tv-menu-wrap")) {
      $("interval-menu").hidden = true;
      $("charttype-menu").hidden = true;
    }
  });
  $("undo-btn").addEventListener("click", undoDrawing);
  $("redo-btn").addEventListener("click", redoDrawing);
  $("replay-btn").addEventListener("click", () => {
    if (state.replay) {
      endReplay(true);
    } else {
      startReplay();
    }
    $("replay-btn").classList.toggle("active", Boolean(state.replay));
  });
  $("replay-play").addEventListener("click", toggleReplayPlay);
  $("replay-step").addEventListener("click", stepReplay);
  $("replay-exit").addEventListener("click", () => endReplay(true));
  $("fullscreen").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
    }
  });
  $("zoom-in").addEventListener("click", () => chart.zoomBy(0.75));
  $("zoom-out").addEventListener("click", () => chart.zoomBy(1.33));
  $("scroll-left").addEventListener("click", () => chart.scrollBy(-1));
  $("scroll-right").addEventListener("click", () => chart.scrollBy(1));
  $("detail-technicals").addEventListener("click", (event) => {
    if (event.target.closest("[data-tech-tab]")) openPanel(event.target.closest("[data-tech-tab]").dataset.techTab);
  });
  $("new-indicator").addEventListener("click", () => {
    openPanel("indicators");
    openEditor(null);
  });
  $("close-editor").addEventListener("click", closeEditor);
  $("run-indicator").addEventListener("click", () => applyEditor(false));
  $("save-indicator").addEventListener("click", () => applyEditor(true));
  $("refresh").addEventListener("click", () => loadData());
  $("live-toggle").addEventListener("click", () => updateSetting("live", !state.settings.live));
  const exportButton = $("export-csv");
  if (exportButton) exportButton.addEventListener("click", exportCsv);
  for (const button of document.querySelectorAll(".tab")) {
    button.addEventListener("click", () => selectTab(button.dataset.tab));
  }
  for (const button of document.querySelectorAll(".snippet")) {
    button.addEventListener("click", () => {
      const text = SNIPPETS[button.dataset.snippet];
      if (text) insertSnippet(text);
    });
  }
  $("snapshot").addEventListener("click", () => {
    try {
      const url = chart.snapshot();
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${state.symbol}-${state.interval}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      showMessage("Could not export the chart image.", true);
    }
  });
  $("watchlist-form").addEventListener("submit", (event) => {
    event.preventDefault();
    addWatchSymbol();
  });
  $("set-chart-type").addEventListener("change", (event) => updateSetting("chartType", event.target.value));
  $("set-background").addEventListener("input", (event) => updateSetting("background", event.target.value));
  $("set-grid-color").addEventListener("input", (event) => updateSetting("gridColor", event.target.value));
  $("set-up-color").addEventListener("input", (event) => updateSetting("upColor", event.target.value));
  $("set-down-color").addEventListener("input", (event) => updateSetting("downColor", event.target.value));
  $("set-up-border-color").addEventListener("input", (event) => updateSetting("upBorderColor", event.target.value));
  $("set-down-border-color").addEventListener("input", (event) => updateSetting("downBorderColor", event.target.value));
  $("set-up-wick-color").addEventListener("input", (event) => updateSetting("upWickColor", event.target.value));
  $("set-down-wick-color").addEventListener("input", (event) => updateSetting("downWickColor", event.target.value));
  $("set-border-visible").addEventListener("change", (event) => updateSetting("borderVisible", event.target.checked));
  $("set-wick-visible").addEventListener("change", (event) => updateSetting("wickVisible", event.target.checked));
  $("set-line-color").addEventListener("input", (event) => updateSetting("lineColor", event.target.value));
  $("set-grid").addEventListener("change", (event) => updateSetting("showGrid", event.target.checked));
  $("set-log").addEventListener("change", (event) => updateSetting("logScale", event.target.checked));
  $("set-live").addEventListener("change", (event) => updateSetting("live", event.target.checked));
  $("set-chart-shift").addEventListener(
    "change",
    (event) => updateSetting("chartShift", clampShift(event.target.value))
  );
  $("reset-view").addEventListener("click", () => chart.resetView());
  $("settings-reset-scale").addEventListener("click", () => chart.resetPriceScale());
}
function setupEditor() {
  const input = $("indicator-code");
  input.addEventListener("input", updateEditorHighlight);
  input.addEventListener("scroll", syncEditorScroll);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.value = `${input.value.slice(0, start)}  ${input.value.slice(end)}`;
      input.selectionStart = input.selectionEnd = start + 2;
      updateEditorHighlight();
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      applyEditor(false);
    }
  });
}
function setupKeyboard() {
  document.addEventListener("keydown", (event) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === "/" && !typing) {
      event.preventDefault();
      openSearch();
    }
    if (mod && event.key.toLowerCase() === "z" && !typing) {
      event.preventDefault();
      if (event.shiftKey) redoDrawing();
      else undoDrawing();
    }
    if (mod && event.key.toLowerCase() === "y" && !typing) {
      event.preventDefault();
      redoDrawing();
    }
    if (event.key === "Escape") {
      chart.cancelAction();
      closeSearch();
      closeAlertModal();
      $("interval-menu").hidden = true;
      $("charttype-menu").hidden = true;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && !typing) {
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
      const entry = sharedChanged ? { key: sharedKey, list: previousShared } : { key: localKey, list: previousLocal };
      state.undoStack.push(entry);
      if (state.undoStack.length > 40) state.undoStack.shift();
      state.redoStack = [];
    }
    if (positions.length) state.drawings[sharedKey] = positions;
    else delete state.drawings[sharedKey];
    for (const key of Object.keys(state.drawings)) {
      if (key === sharedKey || key.split("|")[0] !== state.symbol) continue;
      const list2 = state.drawings[key];
      if (!Array.isArray(list2)) continue;
      const rest = list2.filter((drawing) => !isPositionDrawing(drawing));
      if (rest.length) state.drawings[key] = rest;
      else delete state.drawings[key];
    }
    if (locals.length) state.drawings[localKey] = locals;
    else delete state.drawings[localKey];
    saveDrawings();
    updateHistoryButtons();
  };
  chart.onToolChange = (tool) => setActiveToolButton(tool);
  chart.onLegendClick = (id) => openIndicatorSettings(id);
  chart.onDrawingClick = (id) => openDrawingSettings(id);
}
async function boot() {
  globalThis.__pyview = {
    chart,
    state,
    listBuiltins: () => BUILTIN_INDICATORS.map((entry) => ({ id: entry.id, name: entry.name, pane: entry.pane })),
    visible: () => chart.visible(),
    legendHits: () => chart.legendHits.map((hit) => ({ ...hit })),
    runBuiltin: (id) => {
      const definition = BUILTIN_INDICATORS.find((entry) => entry.id === id);
      if (!definition) return { ok: false, error: "unknown indicator: " + id };
      return runIndicator(definition, candleColumns(state.candles), {}, {
        meta: state.dataMeta,
        precision: chart.precision
      });
    }
  };
  initFactory();
  setupChartCallbacks();
  setupSearch();
  setupPanel();
  setupEditor();
  setupKeyboard();
  setupTools();
  setupEditorDefaults();
  try {
    state.meta = await fetchJSON("/api/meta");
  } catch {
    state.meta = fallbackMeta();
    state.metaOffline = true;
    showMessage(OFFLINE_META_MESSAGE, true);
    setStatus("Offline \xB7 retrying");
  }
  await loadPersistedState();
  applyPanelWidth(state.settings.panelWidth);
  if (!state.active.length) {
    for (const id of [VOLUME_INDICATOR_ID, "builtin:sessions", "builtin:liquidity"]) {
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
        hidden: false
      });
    }
  }
  chart.setOptions(chartOptionsFromSettings());
  chart.setChartShift(state.settings.chartShift);
  $("symbol-input").value = state.symbol;
  updateSymbolHeader();
  renderIntervals();
  renderRanges();
  renderLibrary();
  renderActiveList();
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
  state.clockTimer = setInterval(updateClock, 1e3);
  selectTab(state.tab);
  state.quoteTimer = setInterval(() => {
    if (!document.hidden) fetchQuotes();
  }, 5e3);
  await loadData();
  fetchQuotes();
  if (state.metaOffline) retryMeta();
}
async function retryMeta(attempt = 0) {
  clearTimeout(state.metaRetry);
  try {
    const meta = await fetchJSON("/api/meta");
    if (!meta || !Array.isArray(meta.intervals) || !meta.intervals.length) {
      throw new Error("Invalid server metadata");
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
    if ($("chart-message").textContent === OFFLINE_META_MESSAGE) hideMessage();
    setStatus("Connected");
    if (!state.candles.length) loadData();
    return;
  } catch {
    state.metaOffline = true;
  }
  if (attempt < 20) {
    state.metaRetry = setTimeout(
      () => retryMeta(attempt + 1),
      Math.min(3e4, 2e3 + attempt * 1e3)
    );
  }
}
function setupEditorDefaults() {
  $("indicator-code").value = INDICATOR_TEMPLATE;
  updateEditorHighlight();
  $("indicator-name").value = "My indicator";
}
boot();
//# sourceMappingURL=app.js.map
