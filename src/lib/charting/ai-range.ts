import type { OHLCVBar, AIRangeOverlay } from '@/lib/charting/types';

export function computeAIRange(
  visibleBars: OHLCVBar[],
  marketDataSnapshotId: string,
  datasetSha256: string
): AIRangeOverlay {
  const now = Date.now();
  if (visibleBars.length < 20) {
    return {
      status: 'INSUFFICIENT_DATA',
      calculated_at_utc_ms: now,
      available_at_utc_ms: visibleBars.length > 0 ? Number(visibleBars[visibleBars.length - 1].time) : now,
      market_data_snapshot_id: marketDataSnapshotId,
      dataset_sha256: datasetSha256,
      evaluation_version: '1.0.0',
    };
  }

  const window = visibleBars.slice(-20);
  let low = Infinity;
  let high = -Infinity;
  let trueRangeSum = 0;

  for (let i = 0; i < window.length; i++) {
    const b = window[i];
    if (
      !Number.isFinite(Number(b.time)) ||
      ![b.open, b.high, b.low, b.close, b.volume].every(Number.isFinite) ||
      b.high < b.low
    ) {
      throw new RangeError(`Invalid bar at visible index ${visibleBars.length - window.length + i}`);
    }
    if (b.low < low) low = b.low;
    if (b.high > high) high = b.high;
    const previousClose = i > 0
      ? window[i - 1].close
      : visibleBars.length > window.length
        ? visibleBars[visibleBars.length - window.length - 1].close
        : b.close;
    trueRangeSum += Math.max(
      b.high - b.low,
      Math.abs(b.high - previousClose),
      Math.abs(b.low - previousClose),
    );
  }

  const atr = trueRangeSum / window.length;
  const mid = (high + low) / 2;
  const relVol = mid > 0 ? atr / mid : 0;
  const displacement = atr > 0
    ? Math.abs(window[window.length - 1].close - window[0].close) / (atr * window.length)
    : 0;
  const regime: AIRangeOverlay['regime'] =
    relVol > 0.03 ? 'volatile' : displacement >= 0.35 ? 'trending' : 'ranging';

  return {
    status: 'READY',
    range_low: low,
    range_high: high,
    atr,
    regime,
    calculated_at_utc_ms: now,
    available_at_utc_ms: Number(window[window.length - 1].time),
    market_data_snapshot_id: marketDataSnapshotId,
    dataset_sha256: datasetSha256,
    evaluation_version: '1.0.0',
  };
}
