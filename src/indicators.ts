// Indicator runtime: compiles built-in and user scripts against the current
// candles and normalises their output for the chart renderer.
import * as ta from './ta';

const PALETTE = ['#4c9aff', '#f2c14e', '#a78bfa', '#22c3e6', '#ff9f43', '#26a69a', '#ef5350'];

function sanitizeSeries(values) {
  if (!Array.isArray(values) && !ArrayBuffer.isView(values)) {
    throw new Error('plot() expects an array of numbers (one per candle).');
  }
  const out = new Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    out[i] = typeof value === 'number' && Number.isFinite(value) ? value : null;
  }
  return out;
}

/**
 * Execute an indicator script against the current candles.
 * Returns { ok, pane, plots, levels, markers, precision, inputs } or { ok:false, error }.
 */
export function runIndicator(definition, candles, inputValues = {}, context = {}) {
  const plots = [];
  const levels = [];
  const markers = [];
  const inputs = [];
  const boxes = [];
  const lines = [];
  const labels = [];
  let pane = definition.pane === 'separate' ? 'separate' : 'overlay';
  let precision = null;
  let outputCalls = 0;

  const candleCount = candles.close.length;

  const indicator = (options = {}) => {
    if (options.pane) pane = options.pane === 'separate' ? 'separate' : 'overlay';
    if (Number.isFinite(options.precision)) precision = options.precision;
  };

  const pushPlot = (type, values, options = {}) => {
    outputCalls += 1;
    plots.push({
      type,
      values: sanitizeSeries(values),
      title: options.title || type,
      color: options.color || PALETTE[plots.length % PALETTE.length],
      colorUp: options.colorUp || '#26a69a',
      colorDown: options.colorDown || '#ef5350',
      width: Number.isFinite(options.width) ? options.width : 1.5,
      dash: Array.isArray(options.dash) ? options.dash : null,
    });
  };

  const plot = (values, options) => pushPlot('line', values, options);
  const area = (values, options) => pushPlot('area', values, options);
  const histogram = (values, options) => pushPlot('histogram', values, options);

  const addLevel = (value, options = {}) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      levels.push({ value, color: options.color || '#5c6270', dash: [4, 4] });
    }
  };
  const levelList = (list) => {
    for (const entry of list || []) {
      if (entry && typeof entry === 'object') addLevel(entry.value, entry);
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
      color: options.color || '#2962ff',
      opacity: Number.isFinite(options.opacity) ? options.opacity : 0.15,
      border: options.border || null,
      borderOpacity: Number.isFinite(options.borderOpacity) ? options.borderOpacity : 0.8,
      borderWidth: Number.isFinite(options.borderWidth) ? options.borderWidth : 1,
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
      color: options.color || '#787b86',
      width: Number.isFinite(options.width) ? options.width : 1,
      dash: Array.isArray(options.dash) ? options.dash : null,
    });
  };

  const label = (x, y, options = {}) => {
    outputCalls += 1;
    if (!Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return;
    labels.push({
      x: Number(x),
      y: Number(y),
      text: options.text == null ? '' : String(options.text),
      color: options.color || '#dfe4ee',
      align: options.align === 'left' ? 'left' : options.align === 'center' ? 'center' : 'right',
      size: Number.isFinite(options.size) ? options.size : 10,
      background: options.background || null,
    });
  };

  const marker = (index, options = {}) => {
    outputCalls += 1;
    const at = Number(index);
    if (!Number.isInteger(at) || at < 0 || at >= candleCount) return;
    markers.push({
      index: at,
      price: Number.isFinite(options.price) ? options.price : null,
      text: options.text == null ? '' : String(options.text),
      color: options.color || '#f2c14e',
      position: options.position === 'below' ? 'below' : 'above',
    });
  };

  const input = {
    number(label, fallback) {
      if (!inputs.some((item) => item.label === label)) {
        inputs.push({ label, type: 'number', default: fallback });
      }
      const value = inputValues[label];
      return value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))
        ? Number(value)
        : fallback;
    },
    bool(label, fallback) {
      if (!inputs.some((item) => item.label === label)) {
        inputs.push({ label, type: 'bool', default: Boolean(fallback) });
      }
      const value = inputValues[label];
      if (value === undefined || value === null || value === '') return Boolean(fallback);
      return value === true || value === 'true' || value === 1;
    },
    string(label, fallback) {
      if (!inputs.some((item) => item.label === label)) {
        inputs.push({ label, type: 'string', default: String(fallback ?? '') });
      }
      const value = inputValues[label];
      return value === undefined || value === null ? fallback : String(value);
    },
  };

  try {
    // eslint-disable-next-line no-new-func
    const compiled = new Function(
      'candles',
      'ta',
      'input',
      'plot',
      'area',
      'histogram',
      'levels',
      'hline',
      'indicator',
      'marker',
      'box',
      'seg',
      'label',
      'ctx',
      definition.code,
    );
    compiled(
      candles,
      ta,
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
      context || {},
    );
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : String(error) };
  }

  if (!outputCalls && !definition.allowEmpty) {
    return { ok: false, error: 'The script produced no output. Call plot(), area(), histogram(), marker() or box().' };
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
    name: definition.name,
  };
}

export const INDICATOR_TEMPLATE = `// Scripting API ------------------------------------------------------------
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

// Shared detection helpers for the LuxAlgo-style price-action indicators.
// They are inlined into each script because indicator code runs in its own
// Function scope. Everything here returns plain data; scripts render it.
const LUX_HELPERS = `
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

export const BUILTIN_INDICATORS = [
  {
    // Rendered by the chart's dedicated volume strip rather than the generic
    // pane renderer, so it can keep the candle-direction colours and the
    // compact strip height. The app toggles it like any other indicator.
    id: 'builtin:volume',
    name: 'Volume',
    short: 'VOL',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 0 })
histogram(candles.volume, { title: 'Volume', colorUp: '#26a69a', colorDown: '#ef5350' })
`,
  },
  {
    id: 'builtin:sma',
    name: 'Simple Moving Average',
    short: 'SMA',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.sma(candles.close, length), {
  title: 'SMA ' + length,
  color: '#f2c14e',
  width: 2,
})
`,
  },
  {
    id: 'builtin:ema',
    name: 'Exponential Moving Average',
    short: 'EMA',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 50)
plot(ta.ema(candles.close, length), {
  title: 'EMA ' + length,
  color: '#4c9aff',
  width: 2,
})
`,
  },
  {
    id: 'builtin:wma',
    name: 'Weighted Moving Average',
    short: 'WMA',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.wma(candles.close, length), {
  title: 'WMA ' + length,
  color: '#a78bfa',
  width: 2,
})
`,
  },
  {
    id: 'builtin:bbands',
    name: 'Bollinger Bands',
    short: 'BB',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const mult = input.number('Std Dev', 2)
const bands = ta.bbands(candles.close, length, mult)

plot(bands.upper, { title: 'Upper', color: '#7a5cff', width: 1.2 })
plot(bands.basis, { title: 'Basis', color: '#aab2c5', width: 1.2 })
plot(bands.lower, { title: 'Lower', color: '#7a5cff', width: 1.2 })
`,
  },
  {
    id: 'builtin:donchian',
    name: 'Donchian Channels',
    short: 'DC',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const channels = ta.donchian(candles.high, candles.low, length)

plot(channels.upper, { title: 'Upper', color: '#26a69a', width: 1.4 })
plot(channels.middle, { title: 'Middle', color: '#aab2c5', width: 1.2 })
plot(channels.lower, { title: 'Lower', color: '#ef5350', width: 1.4 })
`,
  },
  {
    id: 'builtin:supertrend',
    name: 'Supertrend',
    short: 'ST',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:vwap',
    name: 'VWAP',
    short: 'VWAP',
    pane: 'overlay',
    code: `indicator({ pane: 'overlay' })
plot(ta.vwap(candles.high, candles.low, candles.close, candles.volume), {
  title: 'VWAP',
  color: '#22c3e6',
  width: 2,
})
`,
  },
  {
    id: 'builtin:emacross',
    name: 'EMA Cross Signals',
    short: 'XA',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:rsi',
    name: 'Relative Strength Index',
    short: 'RSI',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
plot(ta.rsi(candles.close, length), {
  title: 'RSI ' + length,
  color: '#a78bfa',
  width: 2,
})
levels([30, 70])
`,
  },
  {
    id: 'builtin:macd',
    name: 'MACD',
    short: 'MACD',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 3 })
const fast = input.number('Fast', 12)
const slow = input.number('Slow', 26)
const signalLength = input.number('Signal', 9)
const result = ta.macd(candles.close, fast, slow, signalLength)

histogram(result.histogram, { title: 'Histogram', colorUp: '#26a69a', colorDown: '#ef5350' })
plot(result.line, { title: 'MACD', color: '#4c9aff', width: 2 })
plot(result.signal, { title: 'Signal', color: '#f2c14e', width: 2 })
levels([0])
`,
  },
  {
    id: 'builtin:stoch',
    name: 'Stochastic',
    short: 'STOCH',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const smooth = input.number('Smooth', 3)
const result = ta.stochastic(candles.high, candles.low, candles.close, length, smooth, smooth)

plot(result.k, { title: '%K', color: '#4c9aff', width: 2 })
plot(result.d, { title: '%D', color: '#f2c14e', width: 2 })
levels([20, 80])
`,
  },
  {
    id: 'builtin:adx',
    name: 'Average Directional Index',
    short: 'ADX',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const result = ta.adx(candles.high, candles.low, candles.close, length)

plot(result.adx, { title: 'ADX', color: '#f2c14e', width: 2 })
plot(result.plusDI, { title: '+DI', color: '#26a69a', width: 1.4 })
plot(result.minusDI, { title: '-DI', color: '#ef5350', width: 1.4 })
levels([25])
`,
  },
  {
    id: 'builtin:atr',
    name: 'Average True Range',
    short: 'ATR',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 4 })
const length = input.number('Length', 14)
plot(ta.atr(candles.high, candles.low, candles.close, length), {
  title: 'ATR ' + length,
  color: '#ff9f43',
  width: 2,
})
`,
  },
  {
    id: 'builtin:obv',
    name: 'On Balance Volume',
    short: 'OBV',
    pane: 'separate',
    code: `indicator({ pane: 'separate', precision: 0 })
plot(ta.obv(candles.close, candles.volume), {
  title: 'OBV',
  color: '#22c3e6',
  width: 2,
})
`,
  },
  {
    id: 'builtin:lux-smc',
    name: 'Smart Money Concepts (SMC) [LuxAlgo]',
    short: 'SMC',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-fvg',
    name: 'Fair Value Gaps [LuxAlgo]',
    short: 'FVG',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-orderblocks',
    name: 'Order Blocks [LuxAlgo]',
    short: 'OB',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-marketstructure',
    name: 'Market Structure (BOS / CHoCH) [LuxAlgo]',
    short: 'MS',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-sr',
    name: 'Support & Resistance Levels with Breaks [LuxAlgo]',
    allowEmpty: true,
    short: 'S/R',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-trendlines',
    name: 'Trendlines with Breaks [LuxAlgo]',
    allowEmpty: true,
    short: 'TL',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-eqhl',
    name: 'Equal Highs & Lows [LuxAlgo]',
    allowEmpty: true,
    short: 'EQH/EQL',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-nwe',
    name: 'Nadaraya-Watson Envelope [LuxAlgo]',
    short: 'NWE',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-volumeprofile',
    name: 'Volume Profile [LuxAlgo]',
    short: 'VP',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:sessions',
    name: 'Trading Sessions',
    short: 'SESSIONS',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:liquidity',
    name: 'Liquidity Pools [LuxAlgo]',
    short: 'LIQ',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-voids',
    name: 'Liquidity Voids [LuxAlgo]',
    short: 'VOID',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-premium-discount',
    name: 'Premium / Discount Zones [LuxAlgo]',
    short: 'P/D',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-killzones',
    name: 'ICT Killzones [LuxAlgo]',
    short: 'KZ',
    pane: 'overlay',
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
`,
  },
  {
    id: 'builtin:lux-squeeze',
    name: 'Squeeze Momentum [LuxAlgo]',
    short: 'SQZ',
    pane: 'separate',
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
`,
  },
  {
    id: 'builtin:lux-wavetrend',
    name: 'WaveTrend Oscillator [LuxAlgo]',
    short: 'WT',
    pane: 'separate',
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
`,
  },
  {
    id: 'builtin:lux-divergences',
    name: 'Divergences (RSI) [LuxAlgo]',
    short: 'DIV',
    pane: 'overlay',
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
`,
  },
];
