import type { OHLCVBar } from '@/lib/charting/types';

export interface MACDResult {
  macd: (number | null)[];
  signal: (number | null)[];
  histogram: (number | null)[];
}

export interface BollingerResult {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
}

export function computeSMA(closes: number[], period: number): (number | null)[] {
  if (period < 1) throw new Error('SMA period must be >= 1');
  const out: (number | null)[] = new Array(closes.length).fill(null);
  let sum = 0;
  for (let i = 0; i < closes.length; i++) {
    sum += closes[i];
    if (i >= period) sum -= closes[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function computeEMA(closes: number[], period: number): (number | null)[] {
  if (period < 1) throw new Error('EMA period must be >= 1');
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length < period) return out;

  const k = 2 / (period + 1);
  let seedSum = 0;
  for (let i = 0; i < period; i++) seedSum += closes[i];
  let prevEma = seedSum / period;
  out[period - 1] = prevEma;

  for (let i = period; i < closes.length; i++) {
    prevEma = closes[i] * k + prevEma * (1 - k);
    out[i] = prevEma;
  }
  return out;
}

export function computeRSI(closes: number[], period = 14): (number | null)[] {
  if (period < 1) throw new Error('RSI period must be >= 1');
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gainSum += diff;
    else lossSum += -diff;
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const calcRsi = (g: number, l: number) => {
    if (g === 0 && l === 0) return 50.0;
    if (l === 0) return 100.0;
    if (g === 0) return 0.0;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  };

  out[period] = calcRsi(avgGain, avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = calcRsi(avgGain, avgLoss);
  }
  return out;
}

export function computeMACD(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): MACDResult {
  const emaFast = computeEMA(closes, fast);
  const emaSlow = computeEMA(closes, slow);
  const macd: (number | null)[] = new Array(closes.length).fill(null);
  const signal: (number | null)[] = new Array(closes.length).fill(null);
  const histogram: (number | null)[] = new Array(closes.length).fill(null);

  const validMacd: number[] = [];
  const validIndices: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (emaFast[i] !== null && emaSlow[i] !== null) {
      const val = (emaFast[i] as number) - (emaSlow[i] as number);
      macd[i] = val;
      validMacd.push(val);
      validIndices.push(i);
    }
  }

  const sigValues = computeEMA(validMacd, signalPeriod);
  for (let j = 0; j < sigValues.length; j++) {
    if (sigValues[j] !== null) {
      const idx = validIndices[j];
      signal[idx] = sigValues[j];
      histogram[idx] = (macd[idx] as number) - (sigValues[j] as number);
    }
  }

  return { macd, signal, histogram };
}

export function computeBollingerBands(
  closes: number[],
  period = 20,
  stdDevMult = 2
): BollingerResult {
  if (period < 1 || stdDevMult <= 0) throw new Error('Invalid Bollinger parameters');
  const middle = computeSMA(closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);

  for (let i = period - 1; i < closes.length; i++) {
    const mean = middle[i] as number;
    let sqSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const d = closes[j] - mean;
      sqSum += d * d;
    }
    const std = Math.sqrt(sqSum / period); // ddof=0
    upper[i] = mean + stdDevMult * std;
    lower[i] = mean - stdDevMult * std;
  }

  return { upper, middle, lower };
}

export function computeVWAP(bars: OHLCVBar[]): (number | null)[] {
  const out: (number | null)[] = new Array(bars.length).fill(null);
  let cumPV = 0;
  let cumVol = 0;
  let currentDay = '';
  let lastValid: number | null = null;

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const dayKey = new Date(Number(b.time)).toISOString().slice(0, 10);
    if (dayKey !== currentDay) {
      currentDay = dayKey;
      cumPV = 0;
      cumVol = 0;
      lastValid = null;
    }
    const vol = Number.isFinite(b.volume) && b.volume > 0 ? b.volume : 0;
    if (vol > 0) {
      const typical = (b.high + b.low + b.close) / 3;
      cumPV += typical * vol;
      cumVol += vol;
      lastValid = cumPV / cumVol;
      out[i] = lastValid;
    } else {
      out[i] = lastValid;
    }
  }
  return out;
}
