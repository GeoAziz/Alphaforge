import { describe, expect, it } from 'vitest';
import { aggregateBars, getCustomIntervalSeconds } from '@/lib/charting/market-interval-aggregation';

describe('custom market interval aggregation', () => {
  it('aggregates minute candles into UTC-aligned custom bars', () => {
    const baseTime = Math.ceil(1_700_000_000_000 / (7 * 60_000)) * (7 * 60_000);
    const bars = Array.from({ length: 7 }, (_, index) => ({
      time: baseTime + index * 60_000,
      open: 100 + index,
      high: 101 + index,
      low: 99 + index,
      close: 100.5 + index,
      volume: 10,
      is_final: true,
    }));

    const result = aggregateBars(bars, 7 * 60, 60);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      open: 100,
      high: 107,
      low: 99,
      close: 106.5,
      volume: 70,
    });
  });

  it('parses only supported custom interval syntax', () => {
    expect(getCustomIntervalSeconds('3h')).toBe(10_800);
    expect(getCustomIntervalSeconds('1M')).toBeNull();
    expect(getCustomIntervalSeconds('0m')).toBeNull();
    expect(getCustomIntervalSeconds('3d')).toBeNull();
  });
});
