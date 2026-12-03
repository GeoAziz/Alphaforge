import { CanonicalBar, CandleCorrectionEvent } from '@/lib/charting/types';

export interface CandleReconciliationResult {
  bars: CanonicalBar[];
  corrections: CandleCorrectionEvent[];
}

function identity(bar: CanonicalBar): string {
  return [
    bar.provenance.provider_id,
    bar.canonical_instrument_id,
    bar.interval,
    bar.time_utc_ms,
  ].join('|');
}

function orderingValue(bar: CanonicalBar): number {
  return bar.sequence_id ?? bar.provenance.ingested_at_utc_ms;
}

function hasValidCandle(bar: CanonicalBar): boolean {
  return [
    bar.time_utc_ms,
    bar.open,
    bar.high,
    bar.low,
    bar.close,
    bar.volume,
    bar.provenance.ingested_at_utc_ms,
  ].every(Number.isFinite) &&
    bar.high >= Math.max(bar.open, bar.close, bar.low) &&
    bar.low <= Math.min(bar.open, bar.close, bar.high) &&
    bar.volume >= 0;
}

function candleValuesMatch(left: CanonicalBar, right: CanonicalBar): boolean {
  return left.open === right.open &&
    left.high === right.high &&
    left.low === right.low &&
    left.close === right.close &&
    left.volume === right.volume;
}

export function reconcileCanonicalBars(
  currentBars: readonly CanonicalBar[],
  incomingBars: readonly CanonicalBar[],
  detectedAtUtcMs = Date.now(),
): CandleReconciliationResult {
  const reconciled = new Map<string, CanonicalBar>();
  const corrections: CandleCorrectionEvent[] = [];

  for (const bar of currentBars) {
    if (!hasValidCandle(bar)) throw new RangeError(`Invalid existing candle at ${bar.time_utc_ms}`);
    reconciled.set(identity(bar), bar);
  }

  for (const incoming of incomingBars) {
    if (!hasValidCandle(incoming)) throw new RangeError(`Invalid incoming candle at ${incoming.time_utc_ms}`);
    const key = identity(incoming);
    const existing = reconciled.get(key);
    if (!existing) {
      reconciled.set(key, incoming);
      continue;
    }

    if (existing.is_final) {
      if (!candleValuesMatch(existing, incoming)) {
        const eventId = [
          'candle-correction',
          key,
          orderingValue(incoming),
          incoming.open,
          incoming.high,
          incoming.low,
          incoming.close,
          incoming.volume,
        ].join(':');
        if (!corrections.some((event) => event.event_id === eventId)) {
          corrections.push({
            event_id: eventId,
            type: 'CandleCorrectionEvent',
            provider_id: incoming.provenance.provider_id,
            canonical_instrument_id: incoming.canonical_instrument_id,
            interval: incoming.interval,
            time_utc_ms: incoming.time_utc_ms,
            original: existing,
            correction: incoming,
            detected_at_utc_ms: detectedAtUtcMs,
          });
        }
      }
      continue;
    }

    const incomingIsNewer = incoming.sequence_id !== undefined && existing.sequence_id !== undefined
      ? incoming.sequence_id >= existing.sequence_id
      : incoming.provenance.ingested_at_utc_ms >= existing.provenance.ingested_at_utc_ms;
    if (incomingIsNewer) {
      reconciled.set(key, incoming);
    }
  }

  return {
    bars: [...reconciled.values()].sort(
      (a, b) => a.time_utc_ms - b.time_utc_ms || a.provenance.provider_id.localeCompare(b.provenance.provider_id),
    ),
    corrections,
  };
}
