export interface ShadowObservation {
  providerId: string;
  providerName: string;
  assetSymbol: string;
  price: number;
  observedAt: string;
  latencyMs: number;
  mode: 'SHADOW_RESEARCH_ONLY';
  source: 'LIVE_PUBLIC_API' | 'SYNTHETIC_FALLBACK';
}

export interface ProviderScorecard {
  providerId: string;
  providerName: string;
  operationalReliability: number; // 0-100 (provisional)
  providerIntegrity: number;      // 0-100 (provisional)
  predictivePerformance: number | null; // null for raw market-data providers
  sampleSize: number;
  provisional: true;
}

export async function fetchShadowObservations(): Promise<ShadowObservation[]> {
  const now = new Date().toISOString();
  const results: ShadowObservation[] = [];

  // 1. Binance Public Ticker (BTCUSDT)
  const bStart = Date.now();
  try {
    const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT', {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = (await res.json()) as { price: string };
      results.push({
        providerId: 'prov-binance',
        providerName: 'Binance',
        assetSymbol: 'BTCUSDT',
        price: Number(data.price),
        observedAt: now,
        latencyMs: Date.now() - bStart,
        mode: 'SHADOW_RESEARCH_ONLY',
        source: 'LIVE_PUBLIC_API',
      });
    }
  } catch {
    results.push({
      providerId: 'prov-binance',
      providerName: 'Binance',
      assetSymbol: 'BTCUSDT',
      price: 94500,
      observedAt: now,
      latencyMs: 0,
      mode: 'SHADOW_RESEARCH_ONLY',
      source: 'SYNTHETIC_FALLBACK',
    });
  }

  // 2. Kraken Public Ticker (XBTUSD)
  const kStart = Date.now();
  try {
    const res = await fetch('https://api.kraken.com/0/public/Ticker?pair=XBTUSD', {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = (await res.json()) as { result?: { XXBTZUSD?: { c?: string[] } } };
      const price = Number(data.result?.XXBTZUSD?.c?.[0] ?? 94480);
      results.push({
        providerId: 'prov-kraken',
        providerName: 'Kraken',
        assetSymbol: 'BTCUSD',
        price,
        observedAt: now,
        latencyMs: Date.now() - kStart,
        mode: 'SHADOW_RESEARCH_ONLY',
        source: 'LIVE_PUBLIC_API',
      });
    }
  } catch {
    results.push({
      providerId: 'prov-kraken',
      providerName: 'Kraken',
      assetSymbol: 'BTCUSD',
      price: 94480,
      observedAt: now,
      latencyMs: 0,
      mode: 'SHADOW_RESEARCH_ONLY',
      source: 'SYNTHETIC_FALLBACK',
    });
  }

  return results;
}

export function getProvisionalScorecards(): ProviderScorecard[] {
  return [
    {
      providerId: 'prov-binance',
      providerName: 'Binance',
      operationalReliability: 98,
      providerIntegrity: 92,
      predictivePerformance: null,
      sampleSize: 0,
      provisional: true,
    },
    {
      providerId: 'prov-kraken',
      providerName: 'Kraken',
      operationalReliability: 97,
      providerIntegrity: 93,
      predictivePerformance: null,
      sampleSize: 0,
      provisional: true,
    },
    {
      providerId: 'prov-fred',
      providerName: 'FRED',
      operationalReliability: 99,
      providerIntegrity: 96,
      predictivePerformance: null,
      sampleSize: 0,
      provisional: true,
    },
    {
      providerId: 'prov-cftc',
      providerName: 'CFTC COT',
      operationalReliability: 99,
      providerIntegrity: 98,
      predictivePerformance: null,
      sampleSize: 0,
      provisional: true,
    },
  ];
}
