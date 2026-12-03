import { asEpochMillis } from '@/lib/charting/time-adapter';
import type { OHLCVBar } from '@/lib/charting/types';

interface AggregatableBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  is_final: boolean;
}

export function aggregateOhlcvBars(
  bars: OHLCVBar[],
  intervalSeconds: number,
  baseIntervalSeconds: number,
): OHLCVBar[] {
  const aggregated = aggregateBars(
    bars.map((bar) => ({
      time: Number(bar.time),
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
      volume: bar.volume,
      is_final: bar.isFinal ?? false,
    })),
    intervalSeconds,
    baseIntervalSeconds,
  );
  return aggregated.map((bar) => ({
    time: asEpochMillis(bar.time),
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
    volume: bar.volume,
    isFinal: bar.is_final,
  }));
}

export function getCustomIntervalSeconds(interval: string): number | null {
  const match = /^([1-9]\d*)(m|h|D|W)$/.exec(interval);
  if (!match) return null;
  const value = Number(match[1]);
  const unitSeconds: Record<string, number> = { m: 60, h: 3600, D: 86400, W: 604800 };
  return value * unitSeconds[match[2]];
}

export function isNativeBinanceInterval(interval: string): boolean {
  return new Set([
    '1m', '3m', '5m', '15m', '30m',
    '1h', '2h', '4h', '6h', '8h', '12h',
    '1D', '3D', '1W', '1M',
  ]).has(interval);
}

export function getIntervalBucketStart(timeUtcMs: number, intervalSeconds: number): number {
  const intervalMs = intervalSeconds * 1000;
  const weekOffsetMs = intervalSeconds >= 7 * 86400 ? 3 * 86400 * 1000 : 0;
  return Math.floor((timeUtcMs + weekOffsetMs) / intervalMs) * intervalMs - weekOffsetMs;
}

export function aggregateBars<TBar extends AggregatableBar>(
  bars: TBar[],
  intervalSeconds: number,
  baseIntervalSeconds: number,
): TBar[] {
  const intervalMs = intervalSeconds * 1000;
  const grouped = new Map<number, TBar[]>();
  for (const bar of bars) {
    const bucket = getIntervalBucketStart(bar.time, intervalSeconds);
    const group = grouped.get(bucket);
    if (group) group.push(bar);
    else grouped.set(bucket, [bar]);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left - right)
    .map(([time, group]) => ({
      ...group[0],
      time,
      open: group[0].open,
      high: Math.max(...group.map((bar) => bar.high)),
      low: Math.min(...group.map((bar) => bar.low)),
      close: group[group.length - 1].close,
      volume: group.reduce((sum, bar) => sum + bar.volume, 0),
      is_final: group[group.length - 1].is_final &&
        group[group.length - 1].time + baseIntervalSeconds * 1000 >= time + intervalMs,
    }));
}
