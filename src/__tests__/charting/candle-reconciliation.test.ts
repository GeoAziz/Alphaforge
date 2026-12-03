import { describe, expect, it } from 'vitest';
import { asEpochMillis } from '@/lib/charting/time-adapter';
import { CanonicalBar } from '@/lib/charting/types';
import { reconcileCanonicalBars } from '@/lib/charting/candle-reconciliation';

function bar(overrides: Partial<CanonicalBar> = {}): CanonicalBar {
  const base: CanonicalBar = {
    canonical_instrument_id: 'af:cry:BTCUSDT',
    interval: '1m',
    time_utc_ms: 1_700_000_000_000,
    open: 100,
    high: 102,
    low: 99,
    close: 101,
    volume: 10,
    is_final: false,
    aggregation_mode: 'exchange_generated',
    market_session_state: '24x7',
    provenance: {
      provider_id: 'binance',
      source_authority: 'exchange_direct',
      delivery_path: 'bff_direct_dev',
      feed_entitlement: 'public_free',
      operational_freshness: 'realtime',
      ingested_at_utc_ms: 1,
    },
  };
  return {
    ...base,
    ...overrides,
    provenance: { ...base.provenance, ...overrides.provenance },
    time_utc_ms: Number(asEpochMillis(overrides.time_utc_ms ?? base.time_utc_ms)),
  };
}

describe('canonical candle recovery', () => {
  it('replaces forming bars by event order and preserves final bars with correction events', () => {
    const forming = bar({ sequence_id: 1 });
    const newerForming = bar({ close: 101.5, sequence_id: 2, provenance: { ...forming.provenance, ingested_at_utc_ms: 2 } });
    const finalized = bar({ close: 102, high: 103, is_final: true, sequence_id: 3, provenance: { ...forming.provenance, ingested_at_utc_ms: 3 } });
    const lateConflict = bar({ close: 101.8, sequence_id: 4, provenance: { ...forming.provenance, ingested_at_utc_ms: 4 } });

    const result = reconcileCanonicalBars([forming], [newerForming, finalized, lateConflict], 10);
    expect(result.bars).toHaveLength(1);
    expect(result.bars[0]).toMatchObject({ close: 102, is_final: true });
    expect(result.corrections).toHaveLength(1);
    expect(result.corrections[0]).toMatchObject({
      type: 'CandleCorrectionEvent',
      original: { close: 102 },
      correction: { close: 101.8 },
      detected_at_utc_ms: 10,
    });
  });

  it('deduplicates unchanged REST/stream bars using canonical identity', () => {
    const existing = bar({ is_final: true });
    const result = reconcileCanonicalBars([existing], [existing]);
    expect(result.bars).toHaveLength(1);
    expect(result.corrections).toHaveLength(0);
  });
});
