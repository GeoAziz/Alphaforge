import type {
  IPriceLine,
  ISeriesApi,
  SeriesMarker,
  UTCTimestamp,
} from 'lightweight-charts';
import type { MarketSnapshotRef, OHLCVBar } from '@/lib/charting/types';
import { toChartTimestamp } from '@/lib/charting/time-adapter';

export interface SignalEvaluationForChart {
  signal_id: string;
  canonical_instrument_id: string;
  interval: string;
  available_at_utc_ms: number;
  entry: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  confidence: number | null;
  regime: string | null;
  supervisory_decision: string | null;
  snapshot_ref: MarketSnapshotRef | null;
}

export type SignalOverlayStatus =
  | { status: 'hidden' }
  | { status: 'REPRODUCIBILITY_INCOMPLETE'; signal_id: string; reasons: string[] }
  | { status: 'NOT_YET_AVAILABLE'; signal_id: string; available_at_utc_ms: number }
  | { status: 'VISIBLE'; signal_id: string; snapshot_ref: MarketSnapshotRef };

type SignalOverlaySeries = Pick<
  ISeriesApi<'Candlestick'>,
  'createPriceLine' | 'removePriceLine' | 'setMarkers'
>;

const REQUIRED_SNAPSHOT_FIELDS: Array<keyof MarketSnapshotRef> = [
  'market_data_snapshot_id',
  'schema_version',
  'canonical_instrument_id',
  'interval',
  'start_utc_ms',
  'end_utc_ms',
  'dataset_sha256',
  'provenance',
];

export class SignalOverlayAdapter {
  private priceLines: IPriceLine[] = [];

  constructor(private readonly series: SignalOverlaySeries) {}

  public clear(): SignalOverlayStatus {
    this.priceLines.forEach((line) => this.series.removePriceLine(line));
    this.priceLines = [];
    this.series.setMarkers([]);
    return { status: 'hidden' };
  }

  public render(
    evaluation: SignalEvaluationForChart,
    visibleBars: readonly OHLCVBar[],
    replayCursorUtcMs?: number,
  ): SignalOverlayStatus {
    this.clear();
    const snapshot = evaluation.snapshot_ref;
    const missing = snapshot
      ? REQUIRED_SNAPSHOT_FIELDS.filter((field) => {
          const value = snapshot[field];
          return value === undefined || value === null || value === '';
        })
      : ['MarketSnapshotRef'];
    if (missing.length > 0) {
      return {
        status: 'REPRODUCIBILITY_INCOMPLETE',
        signal_id: evaluation.signal_id,
        reasons: missing.map(String),
      };
    }

    if (
      !Number.isFinite(evaluation.available_at_utc_ms) ||
      (replayCursorUtcMs !== undefined && evaluation.available_at_utc_ms > replayCursorUtcMs)
    ) {
      return {
        status: 'NOT_YET_AVAILABLE',
        signal_id: evaluation.signal_id,
        available_at_utc_ms: evaluation.available_at_utc_ms,
      };
    }

    const visibleEndUtcMs = visibleBars.length
      ? Number(visibleBars[visibleBars.length - 1].time)
      : -Infinity;
    if (
      replayCursorUtcMs !== undefined &&
      evaluation.available_at_utc_ms > Math.min(replayCursorUtcMs, visibleEndUtcMs)
    ) {
      return {
        status: 'NOT_YET_AVAILABLE',
        signal_id: evaluation.signal_id,
        available_at_utc_ms: evaluation.available_at_utc_ms,
      };
    }
    if (replayCursorUtcMs === undefined && evaluation.available_at_utc_ms > Date.now()) {
      return {
        status: 'NOT_YET_AVAILABLE',
        signal_id: evaluation.signal_id,
        available_at_utc_ms: evaluation.available_at_utc_ms,
      };
    }

    const firstBar = visibleBars[0];
    if (
      !firstBar ||
      evaluation.canonical_instrument_id !== snapshot!.canonical_instrument_id ||
      evaluation.interval !== snapshot!.interval ||
      Number(firstBar.time) < snapshot!.start_utc_ms ||
      visibleEndUtcMs > snapshot!.end_utc_ms
    ) {
      return {
        status: 'REPRODUCIBILITY_INCOMPLETE',
        signal_id: evaluation.signal_id,
        reasons: ['Snapshot scope does not cover this chart view'],
      };
    }

    const levels = [
      { price: evaluation.entry, title: 'Entry', color: '#2962ff' },
      { price: evaluation.stop_loss, title: 'Stop Loss', color: '#f23645' },
      { price: evaluation.take_profit, title: 'Take Profit', color: '#089981' },
    ] as const;
    for (const level of levels) {
      if (level.price === null) continue;
      if (!Number.isFinite(level.price)) {
        this.clear();
        return {
          status: 'REPRODUCIBILITY_INCOMPLETE',
          signal_id: evaluation.signal_id,
          reasons: [`Invalid ${level.title} price`],
        };
      }
      this.priceLines.push(this.series.createPriceLine({
        price: level.price,
        color: level.color,
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: level.title,
      }));
    }

    const markerBar = [...visibleBars].reverse().find(
      (bar) => Number(bar.time) <= evaluation.available_at_utc_ms,
    );
    if (!markerBar) {
      return {
        status: 'NOT_YET_AVAILABLE',
        signal_id: evaluation.signal_id,
        available_at_utc_ms: evaluation.available_at_utc_ms,
      };
    }
    const markerTime = toChartTimestamp(markerBar.time) as UTCTimestamp;
    const direction = evaluation.entry === null ? 'Signal' : 'Entry';
    const details = [
      direction,
      evaluation.confidence === null ? null : `${(evaluation.confidence * 100).toFixed(0)}%`,
      evaluation.regime,
      evaluation.supervisory_decision,
    ].filter(Boolean).join(' · ');
    const markers: SeriesMarker<UTCTimestamp>[] = [{
      time: markerTime,
      position: evaluation.entry !== null && evaluation.entry < (visibleBars.at(-1)?.close ?? evaluation.entry)
        ? 'belowBar'
        : 'aboveBar',
      color: '#8b5cf6',
      shape: 'circle',
      text: details,
      size: 1,
    }];
    this.series.setMarkers(markers);
    return {
      status: 'VISIBLE',
      signal_id: evaluation.signal_id,
      snapshot_ref: snapshot!,
    };
  }
}
