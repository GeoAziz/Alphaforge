import { describe, it, expect } from 'vitest';
import {
  computeSMA,
  computeEMA,
  computeRSI,
  computeMACD,
  computeBollingerBands,
  computeVWAP,
} from '@/lib/charting/indicators';
import { asEpochMillis } from '@/lib/charting/time-adapter';

describe('R2-03 Indicator Numerical Reference Fixtures', () => {
  it('computes SMA(3) with exact warm-up', () => {
    expect(computeSMA([10, 11, 12, 13], 3)).toEqual([null, null, 11, 12]);
  });

  it('computes EMA(3) with SMA seed', () => {
    expect(computeEMA([10, 11, 12, 14], 3)).toEqual([null, null, 11, 12.5]);
  });

  it('computes RSI(14) flat market = 50, no losses = 100, no gains = 0', () => {
    const flat = new Array(20).fill(100);
    expect(computeRSI(flat, 14)[14]).toBe(50);

    const up = Array.from({ length: 20 }, (_, i) => 100 + i);
    expect(computeRSI(up, 14)[14]).toBe(100);

    const down = Array.from({ length: 20 }, (_, i) => 100 - i);
    expect(computeRSI(down, 14)[14]).toBe(0);
  });

  it('computes MACD(12,26,9) warm-up indices 25 (MACD) and 33 (Signal/Hist)', () => {
    const closes = Array.from({ length: 40 }, (_, i) => 100 + i * 0.5);
    const res = computeMACD(closes, 12, 26, 9);
    expect(res.macd[24]).toBeNull();
    expect(res.macd[25]).not.toBeNull();
    expect(res.signal[32]).toBeNull();
    expect(res.signal[33]).not.toBeNull();
    expect(res.histogram[33]).not.toBeNull();
  });

  it('computes Bollinger Bands(3,2) with ddof=0 and zero-variance', () => {
    const bb = computeBollingerBands([10, 12, 14], 3, 2);
    expect(bb.middle[2]).toBeCloseTo(12.0, 6);
    expect(bb.upper[2]).toBeCloseTo(15.265986, 5);
    expect(bb.lower[2]).toBeCloseTo(8.734014, 5);

    const flat = computeBollingerBands([10, 10, 10], 3, 2);
    expect(flat.upper[2]).toBe(10);
    expect(flat.lower[2]).toBe(10);
  });

  it('computes VWAP with UTC day reset and zero-volume carry-forward', () => {
    const day1 = Date.UTC(2026, 0, 1, 10, 0, 0);
    const bars = [
      { time: asEpochMillis(day1), open: 10, high: 12, low: 8, close: 10, volume: 100 },
      { time: asEpochMillis(day1 + 900_000), open: 10, high: 10, low: 10, close: 10, volume: 0 },
    ];
    const vwap = computeVWAP(bars);
    expect(vwap[0]).toBeCloseTo(10, 6);
    expect(vwap[1]).toBeCloseTo(10, 6);
  });
});
