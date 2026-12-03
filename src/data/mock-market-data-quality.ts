import { MarketDataQuality } from '@/lib/types';

export const mockMarketDataQualities: MarketDataQuality[] = [
  { asset: 'GLOBAL', source: 'Binance Cluster', latencyMs: 12, checkedAt: null, status: 'Optimal' },
  { asset: 'GLOBAL', source: 'Coinbase Institutional', latencyMs: 45, checkedAt: null, status: 'Optimal' },
  { asset: 'GLOBAL', source: 'Kraken Feed', latencyMs: 150, checkedAt: null, status: 'Degraded' }
];
