// Small technical-analysis library exposed to indicator scripts.
// Every function returns an array the same length as the input, with null
// for bars that do not have enough history yet.

export function sma(source, length) {
  const out = new Array(source.length).fill(null);
  const window = [];
  let sum = 0;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window.length = 0;
      sum = 0;
      continue;
    }
    window.push(value);
    sum += value;
    if (window.length > length) sum -= window.shift();
    if (window.length === length) out[i] = sum / length;
  }
  return out;
}

export function ema(source, length) {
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

// Wilder's smoothing (used by RSI / ATR / ADX).
export function rma(source, length) {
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

export function rsi(source, length = 14) {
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

export function stdev(source, length, population = true) {
  const out = new Array(source.length).fill(null);
  const window = [];
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window.length = 0;
      sum = 0;
      sumSq = 0;
      continue;
    }
    window.push(value);
    sum += value;
    sumSq += value * value;
    if (window.length > length) {
      const removed = window.shift();
      sum -= removed;
      sumSq -= removed * removed;
    }
    if (window.length === length) {
      const mean = sum / length;
      const variance = sumSq / length - mean * mean;
      const divisor = population ? length : length - 1;
      const scaled = variance * (length / divisor);
      out[i] = Math.sqrt(Math.max(scaled, 0));
    }
  }
  return out;
}

export function bbands(source, length = 20, mult = 2) {
  const basis = sma(source, length);
  const dev = stdev(source, length);
  return {
    basis,
    upper: basis.map((value, i) => (value == null ? null : value + mult * dev[i])),
    lower: basis.map((value, i) => (value == null ? null : value - mult * dev[i])),
  };
}

export function macd(source, fast = 12, slow = 26, signal = 9) {
  const fastEma = ema(source, fast);
  const slowEma = ema(source, slow);
  const line = fastEma.map((value, i) =>
    value == null || slowEma[i] == null ? null : value - slowEma[i],
  );
  const signalLine = ema(line, signal);
  const histogram = line.map((value, i) =>
    value == null || signalLine[i] == null ? null : value - signalLine[i],
  );
  return { line, signal: signalLine, histogram };
}

export function trueRange(high, low, close) {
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
      Math.abs(low[i] - close[i - 1]),
    );
  }
  return out;
}

export function atr(high, low, close, length = 14) {
  return rma(trueRange(high, low, close), length);
}

export function highest(source, length) {
  const out = new Array(source.length).fill(null);
  let window = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null) {
      window = [];
      continue;
    }
    window.push(value);
    if (window.length > length) window.shift();
    out[i] = Math.max(...window);
  }
  return out;
}

export function lowest(source, length) {
  const out = new Array(source.length).fill(null);
  let window = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null) {
      window = [];
      continue;
    }
    window.push(value);
    if (window.length > length) window.shift();
    out[i] = Math.min(...window);
  }
  return out;
}

export function change(source, length = 1) {
  return source.map((value, i) => {
    const prev = source[i - length];
    return value == null || prev == null ? null : value - prev;
  });
}

export function roc(source, length = 9) {
  return source.map((value, i) => {
    const prev = source[i - length];
    if (value == null || prev == null || prev === 0) return null;
    return ((value - prev) / prev) * 100;
  });
}

// Session-anchored VWAP over the loaded window.
export function vwap(high, low, close, volume) {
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

export function stochastic(high, low, close, length = 14, smoothK = 3, smoothD = 3) {
  const highestHigh = highest(high, length);
  const lowestLow = lowest(low, length);
  const rawK = close.map((value, i) => {
    if (value == null || highestHigh[i] == null || lowestLow[i] == null) return null;
    const span = highestHigh[i] - lowestLow[i];
    return span === 0 ? 50 : ((value - lowestLow[i]) / span) * 100;
  });
  const k = sma(rawK, smoothK);
  const d = sma(k, smoothD);
  return { k, d };
}

export function wma(source, length) {
  const out = new Array(source.length).fill(null);
  const window = [];
  for (let i = 0; i < source.length; i++) {
    const value = source[i];
    if (value == null || !Number.isFinite(value)) {
      window.length = 0;
      continue;
    }
    window.push(value);
    if (window.length > length) window.shift();
    if (window.length === length) {
      let weighted = 0;
      let denominator = 0;
      for (let j = 0; j < length; j++) {
        weighted += window[j] * (j + 1);
        denominator += j + 1;
      }
      out[i] = weighted / denominator;
    }
  }
  return out;
}

export function obv(close, volume) {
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

export function adx(high, low, close, length = 14) {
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
      Math.abs(low[i] - close[i - 1]),
    );
  }
  const smoothedRange = rma(range, length);
  const smoothedPlus = rma(plusDm, length);
  const smoothedMinus = rma(minusDm, length);
  const ratio = (value, i) =>
    value == null || smoothedRange[i] == null || smoothedRange[i] === 0
      ? null
      : (100 * value) / smoothedRange[i];
  const plusDI = smoothedPlus.map((value, i) => ratio(value, i));
  const minusDI = smoothedMinus.map((value, i) => ratio(value, i));
  const dx = plusDI.map((plus, i) => {
    const minus = minusDI[i];
    if (plus == null || minus == null || plus + minus === 0) return null;
    return (100 * Math.abs(plus - minus)) / (plus + minus);
  });
  return { adx: rma(dx, length), plusDI, minusDI };
}

export function donchian(high, low, length = 20) {
  const upper = highest(high, length);
  const lower = lowest(low, length);
  const middle = upper.map((value, i) =>
    value == null || lower[i] == null ? null : (value + lower[i]) / 2,
  );
  return { upper, middle, lower };
}

export function supertrend(high, low, close, factor = 3, atrLength = 10) {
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
      upper[i] =
        rawUpper < upper[i - 1] || close[i - 1] > upper[i - 1] ? rawUpper : upper[i - 1];
      lower[i] =
        rawLower > lower[i - 1] || close[i - 1] < lower[i - 1] ? rawLower : lower[i - 1];
      if (close[i] > upper[i - 1]) direction[i] = 1;
      else if (close[i] < lower[i - 1]) direction[i] = -1;
      else direction[i] = direction[i - 1] ?? 1;
    }
    line[i] = direction[i] === 1 ? lower[i] : upper[i];
  }
  return { line, upper, lower, direction };
}

export function crossover(a, b) {
  return a.map((value, i) => {
    if (i === 0) return false;
    const prevA = a[i - 1];
    const prevB = b[i - 1];
    const nowB = b[i];
    if (value == null || prevA == null || prevB == null || nowB == null) return false;
    return prevA <= prevB && value > nowB;
  });
}

export function crossunder(a, b) {
  return a.map((value, i) => {
    if (i === 0) return false;
    const prevA = a[i - 1];
    const prevB = b[i - 1];
    const nowB = b[i];
    if (value == null || prevA == null || prevB == null || nowB == null) return false;
    return prevA >= prevB && value < nowB;
  });
}

// Convenience helpers for indicator authors.
export function add(a, b) {
  return a.map((value, i) => (value == null || b[i] == null ? null : value + b[i]));
}

export function subtract(a, b) {
  return a.map((value, i) => (value == null || b[i] == null ? null : value - b[i]));
}

export function multiply(a, b) {
  return a.map((value, i) => (value == null || b[i] == null ? null : value * b[i]));
}

export function scale(source, factor) {
  return source.map((value) => (value == null ? null : value * factor));
}

export function last(source) {
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] != null) return source[i];
  }
  return null;
}
