// AlphaForge Canonical Screener Presets
// 36 Presets across 7 Asset Classes derived from D1 preset-registry.csv
import { FilterNode } from './query-ast';

export interface ScreenerPreset {
  id: string;
  presetId: string;
  label: string;
  assetClass: string;
  sortMetric: string;
  sortDirection: "asc" | "desc";
  filterTree?: FilterNode;
  description?: string;
}

export const STOCKS_PRESETS: ScreenerPreset[] = [
  {"id": "all_stocks", "presetId": "PST-STK-01", "label": "All stocks", "assetClass": "STOCKS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "None (Baseline universe)"}, 
  {"id": "most_capitalized", "presetId": "PST-STK-02", "label": "Most capitalized", "assetClass": "STOCKS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "market_cap > $10,000,000,000"}, 
  {"id": "highest_net_income", "presetId": "PST-STK-03", "label": "Highest net income", "assetClass": "STOCKS", "sortMetric": "free_cash_flow", "sortDirection": "desc", "description": "eps_dil_ttm > 0"}, 
  {"id": "highest_cash", "presetId": "PST-STK-04", "label": "Highest cash", "assetClass": "STOCKS", "sortMetric": "cash_and_equiv", "sortDirection": "desc", "description": "cash_and_equiv > $1,000,000,000"}, 
  {"id": "close_to_new_high_and_undervalued", "presetId": "PST-STK-05", "label": "Close to new-high and undervalued", "assetClass": "STOCKS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "high_52w_prox <= 5% AND pe_ttm < 25"}, 
  {"id": "high_gross_margin_saas", "presetId": "PST-STK-06", "label": "High gross margin SaaS", "assetClass": "STOCKS", "sortMetric": "gross_margin", "sortDirection": "desc", "description": "gross_margin >= 70% AND sector == 'Technology'"}, 
  {"id": "blue_chip_stocks_with_high_rev_emp", "presetId": "PST-STK-07", "label": "Blue chip stocks with high rev/emp", "assetClass": "STOCKS", "sortMetric": "revenue_per_employee", "sortDirection": "desc", "description": "market_cap >= $50,000,000,000"}, 
  {"id": "dividend_blue_chips_for_decades", "presetId": "PST-STK-08", "label": "Dividend blue chips for decades", "assetClass": "STOCKS", "sortMetric": "div_yield_ttm", "sortDirection": "desc", "description": "consecutive_div_years >= 10"}, 
  {"id": "top_gainers", "presetId": "PST-STK-09", "label": "Top gainers", "assetClass": "STOCKS", "sortMetric": "change_percent", "sortDirection": "desc", "description": "change_percent >= +5%"}, 
  {"id": "top_losers", "presetId": "PST-STK-10", "label": "Top losers", "assetClass": "STOCKS", "sortMetric": "change_percent", "sortDirection": "asc", "description": "change_percent <= -5%"}, 
];

export const ETFS_PRESETS: ScreenerPreset[] = [
  {"id": "all_etfs", "presetId": "PST-ETF-01", "label": "All ETFs", "assetClass": "ETFS", "sortMetric": "aum", "sortDirection": "desc", "description": "None (Baseline funds)"}, 
  {"id": "dividend_focused_etfs", "presetId": "PST-ETF-02", "label": "Dividend-focused ETFs", "assetClass": "ETFS", "sortMetric": "div_yield_ttm", "sortDirection": "desc", "description": "div_yield_ttm >= 3.0%"}, 
  {"id": "fixed_income_etfs_with_payouts", "presetId": "PST-ETF-03", "label": "Fixed income ETFs with payouts", "assetClass": "ETFS", "sortMetric": "aum", "sortDirection": "desc", "description": "asset_class == 'Fixed Income'"}, 
  {"id": "etfs_using_leverage", "presetId": "PST-ETF-04", "label": "ETFs using leverage", "assetClass": "ETFS", "sortMetric": "perf_1m", "sortDirection": "desc", "description": "is_leveraged == true"}, 
  {"id": "active_etfs_with_low_expense", "presetId": "PST-ETF-05", "label": "Active ETFs with low expense", "assetClass": "ETFS", "sortMetric": "perf_1y", "sortDirection": "desc", "description": "is_active == true AND expense_ratio <= 0.5%"}, 
];

export const CRYPTO_COINS_PRESETS: ScreenerPreset[] = [
  {"id": "layer_1_coins", "presetId": "PST-COIN-01", "label": "Layer 1 coins", "assetClass": "CRYPTO_COINS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "category == 'Layer 1' AND market_cap >= $10,000,000,000"}, 
  {"id": "defi_coins", "presetId": "PST-COIN-02", "label": "DeFi coins", "assetClass": "CRYPTO_COINS", "sortMetric": "volume_24h", "sortDirection": "desc", "description": "category == 'Decentralized Finance'"}, 
  {"id": "pumped_more_than_10pct_in_24h", "presetId": "PST-COIN-03", "label": "Pumped more than 10% in 24h", "assetClass": "CRYPTO_COINS", "sortMetric": "change_24h", "sortDirection": "desc", "description": "change_24h >= 10.0%"}, 
  {"id": "beaten_down_large_cap_oversold", "presetId": "PST-COIN-04", "label": "Beaten down large cap oversold", "assetClass": "CRYPTO_COINS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "market_cap >= $1,000,000,000 AND rsi_14 < 30"}, 
  {"id": "coins_with_adx_above_25_bullish", "presetId": "PST-COIN-05", "label": "Coins with ADX above 25 bullish", "assetClass": "CRYPTO_COINS", "sortMetric": "market_cap", "sortDirection": "desc", "description": "adx >= 25 AND di_plus > di_minus"}, 
];

export const DEX_PAIRS_PRESETS: ScreenerPreset[] = [
  {"id": "active_dex_pools", "presetId": "PST-DEX-01", "label": "Active DEX pools", "assetClass": "DEX_PAIRS", "sortMetric": "liquidity_tvl", "sortDirection": "desc", "description": "txns_24h >= 1000"}, 
  {"id": "dex_pools_highest_price_gains_24h", "presetId": "PST-DEX-02", "label": "DEX pools highest price gains 24h", "assetClass": "DEX_PAIRS", "sortMetric": "change_24h", "sortDirection": "desc", "description": "liquidity_tvl >= $50,000 AND change_24h >= 20.0%"}, 
  {"id": "highest_volume_on_uniswap_v3", "presetId": "PST-DEX-03", "label": "Highest volume on Uniswap V3", "assetClass": "DEX_PAIRS", "sortMetric": "volume_24h", "sortDirection": "desc", "description": "dex_protocol == 'Uniswap V3'"}, 
  {"id": "top_dex_pools_on_arbitrum", "presetId": "PST-DEX-04", "label": "Top DEX pools on Arbitrum", "assetClass": "DEX_PAIRS", "sortMetric": "liquidity_tvl", "sortDirection": "desc", "description": "chain_network == 'Arbitrum'"}, 
];

export const CEX_PAIRS_PRESETS: ScreenerPreset[] = [
  {"id": "every_pair_ranked_by_volume", "presetId": "PST-CEX-01", "label": "Every pair ranked by volume", "assetClass": "CEX_PAIRS", "sortMetric": "volume_24h", "sortDirection": "desc", "description": "None (Baseline pairs)"}, 
  {"id": "top_gainers_cex", "presetId": "PST-CEX-02", "label": "Top gainers CEX", "assetClass": "CEX_PAIRS", "sortMetric": "change_24h", "sortDirection": "desc", "description": "change_24h >= 5.0%"}, 
  {"id": "top_losers_cex", "presetId": "PST-CEX-03", "label": "Top losers CEX", "assetClass": "CEX_PAIRS", "sortMetric": "change_24h", "sortDirection": "asc", "description": "change_24h <= -5.0%"}, 
  {"id": "binance_usdt_pairs", "presetId": "PST-CEX-04", "label": "Binance USDT pairs", "assetClass": "CEX_PAIRS", "sortMetric": "volume_24h", "sortDirection": "desc", "description": "venue == 'Binance' AND quote_asset == 'USDT'"}, 
];

export const BONDS_PRESETS: ScreenerPreset[] = [
  {"id": "us_treasury_bonds", "presetId": "PST-BND-01", "label": "US Treasury bonds", "assetClass": "BONDS", "sortMetric": "yield_to_maturity", "sortDirection": "desc", "description": "issuer_type == 'Sovereign' AND currency == 'USD'"}, 
  {"id": "corporate_bonds_yield_above_5pct", "presetId": "PST-BND-02", "label": "Corporate bonds yield above 5%", "assetClass": "BONDS", "sortMetric": "yield_to_maturity", "sortDirection": "desc", "description": "issuer_type == 'Corporate' AND yield_to_maturity >= 5.0%"}, 
  {"id": "high_yield_corporate_bonds", "presetId": "PST-BND-03", "label": "High-yield corporate bonds", "assetClass": "BONDS", "sortMetric": "yield_to_maturity", "sortDirection": "desc", "description": "sp_rating IN ['BB+', 'BB', 'B', 'CCC']"}, 
  {"id": "municipal_bonds_highest_yields", "presetId": "PST-BND-04", "label": "Municipal bonds highest yields", "assetClass": "BONDS", "sortMetric": "yield_to_maturity", "sortDirection": "desc", "description": "issuer_type == 'Municipal'"}, 
];

export const FOREX_PRESETS: ScreenerPreset[] = [
  {"id": "major_pairs", "presetId": "PST-FX-01", "label": "Major Pairs", "assetClass": "FOREX", "sortMetric": "volume", "sortDirection": "desc", "description": "pair_category == 'Major'"}, 
  {"id": "minor_pairs", "presetId": "PST-FX-02", "label": "Minor Pairs", "assetClass": "FOREX", "sortMetric": "volume", "sortDirection": "desc", "description": "pair_category == 'Minor'"}, 
  {"id": "exotic_pairs", "presetId": "PST-FX-03", "label": "Exotic Pairs", "assetClass": "FOREX", "sortMetric": "spread", "sortDirection": "asc", "description": "pair_category == 'Exotic'"}, 
  {"id": "top_volatile_currency_pairs", "presetId": "PST-FX-04", "label": "Top volatile currency pairs", "assetClass": "FOREX", "sortMetric": "volatility", "sortDirection": "desc", "description": "volatility >= 1.0%"}, 
];

export function getPresetsByAssetClass(assetClass: string): ScreenerPreset[] {
  const normalized = assetClass.toUpperCase().replace(/-/g, '_');
  switch (normalized) {
    case 'STOCKS': return STOCKS_PRESETS;
    case 'ETFS': return ETFS_PRESETS;
    case 'CRYPTO_COINS': return CRYPTO_COINS_PRESETS;
    case 'DEX_PAIRS': return DEX_PAIRS_PRESETS;
    case 'CEX_PAIRS': return CEX_PAIRS_PRESETS;
    case 'BONDS': return BONDS_PRESETS;
    case 'FOREX': return FOREX_PRESETS;
    default: return STOCKS_PRESETS;
  }
}

export const ALL_CANONICAL_PRESETS: ScreenerPreset[] = [
  ...STOCKS_PRESETS,
  ...ETFS_PRESETS,
  ...CRYPTO_COINS_PRESETS,
  ...DEX_PAIRS_PRESETS,
  ...CEX_PAIRS_PRESETS,
  ...BONDS_PRESETS,
  ...FOREX_PRESETS,
];
