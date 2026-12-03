import { describe, expect, it, vi } from 'vitest';
import { asEpochMillis } from '@/lib/charting/time-adapter';
import { OHLCVBar } from '@/lib/charting/types';
import {
  SignalEvaluationForChart,
  SignalOverlayAdapter,
} from '@/lib/charting/signal-overlay-adapter';

function fixture() {
  const lines: Array<{ price: number; title: string }> = [];
  const removed: unknown[] = [];
  const markers: unknown[][] = [];
  const series = {
    createPriceLine: vi.fn((options: { price: number; title?: string }) => {
      const line = { price: options.price, title: options.title ?? '' };
      lines.push(line);
      return line;
    }),
    removePriceLine: vi.fn((line: unknown) => removed.push(line)),
    setMarkers: vi.fn((next: unknown[]) => markers.push(next)),
  };
  const bars: OHLCVBar[] = Array.from({ length: 3 }, (_, index) => ({
    time: asEpochMillis(1_700_000_000_000 + index * 60_000),
    open: 100,
    high: 102,
    low: 99,
    close: 101,
    volume: 10,
  }));
  const start = Number(bars[0].time);
  const end = Number(bars[bars.length - 1].time);
  const evaluation: SignalEvaluationForChart = {
    signal_id: 'sig-1',
    canonical_instrument_id: 'af:cry:BTCUSDT',
    interval: '1m',
    available_at_utc_ms: end,
    entry: 101,
    stop_loss: 99,
    take_profit: 105,
    confidence: 0.9,
    regime: 'trending',
    supervisory_decision: 'APPROVED',
    snapshot_ref: {
      market_data_snapshot_id: 'snapshot-1',
      schema_version: '1.0.0',
      canonical_instrument_id: 'af:cry:BTCUSDT',
      interval: '1m',
      start_utc_ms: start,
      end_utc_ms: end,
      dataset_sha256: 'a'.repeat(64),
      provenance: {
        provider_id: 'binance',
        source_authority: 'exchange_direct',
        delivery_path: 'bff_direct_dev',
        feed_entitlement: 'public_free',
        operational_freshness: 'realtime',
        ingested_at_utc_ms: end,
      },
    },
  };
  return { series, bars, evaluation, lines, removed, markers };
}

describe('SignalOverlayAdapter', () => {
  it('renders risk levels and traceable marker only after it becomes available', () => {
    const state = fixture();
    const adapter = new SignalOverlayAdapter(state.series as never);

    expect(adapter.render(state.evaluation, state.bars, state.evaluation.available_at_utc_ms - 1).status)
      .toBe('NOT_YET_AVAILABLE');
    const visible = adapter.render(state.evaluation, state.bars, state.evaluation.available_at_utc_ms);
    expect(visible.status).toBe('VISIBLE');
    expect(state.lines.map((line) => line.title)).toEqual(['Entry', 'Stop Loss', 'Take Profit']);
    expect(state.markers.at(-1)).toMatchObject([
      { text: 'Entry · 90% · trending · APPROVED' },
    ]);
  });

  it('fails closed when the snapshot reference is absent and clears old overlays', () => {
    const state = fixture();
    const adapter = new SignalOverlayAdapter(state.series as never);
    adapter.render(state.evaluation, state.bars);
    const result = adapter.render({ ...state.evaluation, snapshot_ref: null }, state.bars);
    expect(result.status).toBe('REPRODUCIBILITY_INCOMPLETE');
    expect(state.removed.length).toBe(3);
    expect(state.markers.at(-1)).toEqual([]);
  });
});
