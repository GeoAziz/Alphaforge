import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import type { MarketDataProvenance } from '@/lib/charting/types';
import {
  aggregateBars,
  getCustomIntervalSeconds,
  isNativeBinanceInterval,
} from '@/lib/charting/market-interval-aggregation';

interface BarDTO {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  is_final: boolean;
}

interface CacheEntry {
  expiresAt: number;
  payload: {
    canonical_instrument_id: string;
    source: string;
    feedClassification: 'live' | 'delayed_15m' | 'indicative';
    provenance: MarketDataProvenance;
    market_data_snapshot_id: string;
    dataset_sha256: string;
    bars: BarDTO[];
  };
}

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, CacheEntry>();

function toBinanceInterval(interval: string): string {
  const map: Record<string, string> = {
    '1m': '1m',
    '3m': '3m',
    '5m': '5m',
    '15m': '15m',
    '30m': '30m',
    '45m': '30m',
    '1h': '1h',
    '2h': '2h',
    '3h': '2h',
    '4h': '4h',
    '1D': '1d',
    '1W': '1w',
    '1M': '1M',
  };
  return map[interval] ?? '15m';
}

async function fetchBinanceBars(
  symbol: string,
  sourceInterval: string,
  targetCount: number,
  startTimeMs?: number,
  endTimeMs?: number,
): Promise<BarDTO[]> {
  const sourceSeconds = getCustomIntervalSeconds(sourceInterval) ??
    (sourceInterval.endsWith('d') ? 86400 : 60);
  const rows: Array<[number, string, string, string, string, string]> = [];
  let cursor = startTimeMs ?? endTimeMs ?? Date.now();
  let remaining = Math.min(10_000, Math.max(1, targetCount));
  const forward = startTimeMs !== undefined;

  for (let page = 0; page < 10 && remaining > 0; page += 1) {
    const pageLimit = Math.min(1000, remaining);
    const params = new URLSearchParams({
      symbol,
      interval: sourceInterval,
      limit: String(pageLimit),
      ...(forward ? { startTime: String(cursor) } : { endTime: String(cursor) }),
    });
    if (forward && endTimeMs !== undefined) params.set('endTime', String(endTimeMs));
    if (!forward && startTimeMs !== undefined) params.set('startTime', String(startTimeMs));
    const response = await fetch(`https://api.binance.com/api/v3/klines?${params.toString()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Binance bars request failed (${response.status})`);
    const pageRows = await response.json() as Array<[number, string, string, string, string, string]>;
    if (!Array.isArray(pageRows) || pageRows.length === 0) break;
    rows.push(...pageRows);
    remaining -= pageRows.length;
    if (pageRows.length < pageLimit) break;
    cursor = forward
      ? pageRows[pageRows.length - 1][0] + sourceSeconds * 1000
      : pageRows[0][0] - 1;
  }

  const uniqueRows = [...new Map(rows.map((row) => [row[0], row])).values()]
    .sort((left, right) => left[0] - right[0]);
  return uniqueRows.map((row) => ({
    time: Number(row[0]),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5]),
    is_final: Number(row[0]) + sourceSeconds * 1000 <= Date.now(),
  }));
}

function toAlpacaTimeframe(interval: string): string {
  const map: Record<string, string> = {
    '1m': '1Min',
    '3m': '5Min',
    '5m': '5Min',
    '15m': '15Min',
    '30m': '30Min',
    '45m': '30Min',
    '1h': '1Hour',
    '2h': '2Hour',
    '3h': '4Hour',
    '4h': '4Hour',
    '1D': '1Day',
    '1W': '1Week',
    '1M': '1Month',
  };
  return map[interval] ?? '15Min';
}

function validateBars(bars: BarDTO[]): BarDTO[] {
  const valid: BarDTO[] = [];
  let prevTime = -Infinity;
  for (const b of bars) {
    if (
      Number.isFinite(b.time) &&
      Number.isFinite(b.open) &&
      Number.isFinite(b.high) &&
      Number.isFinite(b.low) &&
      Number.isFinite(b.close) &&
      Number.isFinite(b.volume) &&
      b.high >= b.low &&
      b.volume >= 0 &&
      b.time > prevTime
    ) {
      valid.push(b);
      prevTime = b.time;
    }
  }
  return valid;
}

function hashBars(bars: BarDTO[]): string {
  return crypto.createHash('sha256').update(JSON.stringify(bars)).digest('hex');
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
  const interval = searchParams.get('interval') || '15m';
  const requestedLimit = Number(searchParams.get('limit') || 240);
  const limit = Math.min(1000, Math.max(1, requestedLimit));
  const startTime = searchParams.get('startTime');
  const endTime = searchParams.get('endTime');
  const startTimeMs = startTime === null ? undefined : Number(startTime);
  const endTimeMs = endTime === null ? undefined : Number(endTime);
  if (
    !Number.isInteger(requestedLimit) ||
    (startTimeMs !== undefined && (!Number.isFinite(startTimeMs) || startTimeMs < 0)) ||
    (endTimeMs !== undefined && (!Number.isFinite(endTimeMs) || endTimeMs < 0)) ||
    (startTimeMs !== undefined && endTimeMs !== undefined && endTimeMs < startTimeMs)
  ) {
    return NextResponse.json({ error: 'Invalid bars request range' }, { status: 400 });
  }

  const isCrypto = symbol.endsWith('USDT') || symbol.endsWith('BUSD');
  const canonicalId = isCrypto ? `af:cry:${symbol}` : `af:eq:${symbol}`;

  const cacheKey = `${symbol}:${interval}:${limit}:${startTimeMs ?? ''}:${endTimeMs ?? ''}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload);
  }

  // 1. Canonical Python MarketDataService proxy when BACKEND_URL is configured
  const backendUrl = process.env.BACKEND_URL;
  if (backendUrl) {
    try {
      const backendParams = new URLSearchParams({ symbol, interval, limit: String(limit) });
      if (startTimeMs !== undefined) backendParams.set('startTime', String(startTimeMs));
      if (endTimeMs !== undefined) backendParams.set('endTime', String(endTimeMs));
      const res = await fetch(
        `${backendUrl.replace(/\/$/, '')}/api/v1/market/bars?${backendParams.toString()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.bars) && data.bars.length > 0) {
          const bars = validateBars(data.bars);
          const datasetSha256 = hashBars(bars);
          const payload = {
            canonical_instrument_id: canonicalId,
            source: data.source || 'python_market_data_service',
            feedClassification: (data.feedClassification || 'live') as 'live' | 'delayed_15m' | 'indicative',
            market_data_snapshot_id: data.market_data_snapshot_id || `snapshot:${datasetSha256.slice(0, 24)}`,
            provenance: {
              provider_id: data.provider_id || 'binance',
              source_authority: data.source_authority || 'exchange_direct',
              delivery_path: 'python_market_data_service' as const,
              feed_entitlement: data.feed_entitlement || 'public_free',
              operational_freshness: data.operational_freshness || 'realtime',
              ingested_at_utc_ms: Date.now(),
            },
            dataset_sha256: datasetSha256,
            bars,
          };
          cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
          return NextResponse.json(payload);
        }
      }
    } catch {
      // Fall through to BFF direct dev path
    }
  }

  // 2. BFF Direct Dev Path (Binance Public REST / Alpaca IEX)
  try {
    if (isCrypto) {
      const requestedSeconds = getCustomIntervalSeconds(interval);
      const aggregate = requestedSeconds !== null && !isNativeBinanceInterval(interval);
      const sourceInterval = aggregate
        ? requestedSeconds < 3600 ? '1m' : requestedSeconds < 86400 ? '1h' : '1d'
        : toBinanceInterval(interval);
      const baseIntervalSeconds = getCustomIntervalSeconds(sourceInterval) ??
        (sourceInterval.endsWith('d') ? 86400 : 60);
      const sourceCount = aggregate
        ? Math.min(10_000, limit * Math.ceil(requestedSeconds! / baseIntervalSeconds) + 2)
        : limit;
      const rawBars = await fetchBinanceBars(
        symbol,
        sourceInterval,
        sourceCount,
        startTimeMs,
        endTimeMs,
      );
      const sourceBars = validateBars(rawBars);
      const bars = aggregate
        ? validateBars(aggregateBars(sourceBars, requestedSeconds!, baseIntervalSeconds)).slice(-limit)
        : sourceBars.slice(-limit);
      if (bars.length > 0) {
        const datasetSha256 = hashBars(bars);
        const payload = {
          canonical_instrument_id: canonicalId,
          source: 'binance_public',
          feedClassification: 'live' as const,
          market_data_snapshot_id: `snapshot:${datasetSha256.slice(0, 24)}`,
          provenance: {
            provider_id: 'binance',
            source_authority: 'exchange_direct' as const,
            delivery_path: 'bff_direct_dev' as const,
            feed_entitlement: 'public_free' as const,
            operational_freshness: 'realtime' as const,
            ingested_at_utc_ms: Date.now(),
          },
          dataset_sha256: datasetSha256,
          bars,
        };
        cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
        return NextResponse.json(payload);
      }
    } else if (process.env.ALPACA_API_KEY && process.env.ALPACA_API_SECRET) {
      const tf = toAlpacaTimeframe(interval);
      const alpacaParams = new URLSearchParams({ timeframe: tf, limit: String(limit), feed: 'iex' });
      if (startTimeMs !== undefined) alpacaParams.set('start', new Date(startTimeMs).toISOString());
      if (endTimeMs !== undefined) alpacaParams.set('end', new Date(endTimeMs).toISOString());
      const url = `https://data.alpaca.markets/v2/stocks/${encodeURIComponent(symbol)}/bars?${alpacaParams.toString()}`;
      const res = await fetch(url, {
        headers: {
          'APCA-API-KEY-ID': process.env.ALPACA_API_KEY,
          'APCA-API-SECRET-KEY': process.env.ALPACA_API_SECRET,
        },
      });
      if (res.ok) {
        const json = (await res.json()) as { bars?: Array<{ t: string; o: number; h: number; l: number; c: number; v: number }> };
        const rawBars = json.bars || [];
        const bars = validateBars(
          rawBars.map((b, idx) => ({
            time: new Date(b.t).getTime(),
            open: b.o,
            high: b.h,
            low: b.l,
            close: b.c,
            volume: b.v,
            is_final: idx < rawBars.length - 1,
          }))
        );
        if (bars.length > 0) {
          const datasetSha256 = hashBars(bars);
          const payload = {
            canonical_instrument_id: canonicalId,
            source: 'alpaca_iex',
            feedClassification: 'live' as const,
            market_data_snapshot_id: `snapshot:${datasetSha256.slice(0, 24)}`,
            provenance: {
              provider_id: 'alpaca',
              source_authority: 'single_exchange_iex' as const,
              delivery_path: 'bff_direct_dev' as const,
              feed_entitlement: 'public_free' as const,
              operational_freshness: 'realtime' as const,
              ingested_at_utc_ms: Date.now(),
            },
            dataset_sha256: datasetSha256,
            bars,
          };
          cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
          return NextResponse.json(payload);
        }
      }
    }
  } catch {
    // Fall through to graceful empty response so client uses isolated simulated fallback
  }

  return NextResponse.json({
    canonical_instrument_id: canonicalId,
    source: 'fallback_required',
    feedClassification: 'indicative',
    market_data_snapshot_id: 'unavailable',
    provenance: {
      provider_id: 'internal_sim',
      source_authority: 'simulated',
      delivery_path: 'offline_fallback',
      feed_entitlement: 'internal_only',
      operational_freshness: 'stale',
      ingested_at_utc_ms: Date.now(),
    },
    dataset_sha256: '',
    bars: [],
  });
}
