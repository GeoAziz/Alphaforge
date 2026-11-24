export interface ColumnDefinition {
  id: string;
  header: string;
  tooltip: string;
  align: 'left' | 'right' | 'center';
  widthPx: number;
  isSticky?: boolean;
  sortable: boolean;
  category: 'Descriptive' | 'Market' | 'Valuation' | 'Financials' | 'Technicals' | 'Dividends';
  format: 'currency' | 'percent' | 'compact_number' | 'number' | 'text' | 'badge' | 'date';
}

export const CANONICAL_COLUMNS: Record<string, ColumnDefinition> = {
  symbol: {
    id: 'symbol',
    header: 'Symbol',
    tooltip: 'Ticker symbol and legal entity name',
    align: 'left',
    widthPx: 220,
    isSticky: true,
    sortable: true,
    category: 'Descriptive',
    format: 'text',
  },
  price: {
    id: 'price',
    header: 'Price',
    tooltip: 'Last traded consolidated trade price',
    align: 'right',
    widthPx: 95,
    sortable: true,
    category: 'Market',
    format: 'currency',
  },
  change_percent: {
    id: 'change_percent',
    header: 'Chg %',
    tooltip: 'Percentage price change from previous session close',
    align: 'right',
    widthPx: 90,
    sortable: true,
    category: 'Market',
    format: 'percent',
  },
  volume: {
    id: 'volume',
    header: 'Vol',
    tooltip: 'Cumulative session share volume across all consolidated tapes',
    align: 'right',
    widthPx: 95,
    sortable: true,
    category: 'Market',
    format: 'compact_number',
  },
  rel_volume: {
    id: 'rel_volume',
    header: 'Rel Vol',
    tooltip: 'Ratio of current intraday volume to 30-day average volume at this time',
    align: 'right',
    widthPx: 85,
    sortable: true,
    category: 'Market',
    format: 'number',
  },
  market_cap: {
    id: 'market_cap',
    header: 'Mkt Cap',
    tooltip: 'Point-in-time common shares outstanding multiplied by price',
    align: 'right',
    widthPx: 120,
    sortable: true,
    category: 'Valuation',
    format: 'compact_number',
  },
  pe_ttm: {
    id: 'pe_ttm',
    header: 'P/E',
    tooltip: 'Trailing twelve months Price-to-Earnings ratio',
    align: 'right',
    widthPx: 85,
    sortable: true,
    category: 'Valuation',
    format: 'number',
  },
  eps_dil_ttm: {
    id: 'eps_dil_ttm',
    header: 'EPS Dil TTM',
    tooltip: 'Diluted earnings per share over trailing twelve months',
    align: 'right',
    widthPx: 105,
    sortable: true,
    category: 'Financials',
    format: 'currency',
  },
  eps_growth_yoy: {
    id: 'eps_growth_yoy',
    header: 'EPS Dil Growth YoY',
    tooltip: 'YoY growth in diluted EPS compared to same trailing period prior year',
    align: 'right',
    widthPx: 130,
    sortable: true,
    category: 'Financials',
    format: 'percent',
  },
  div_yield_ttm: {
    id: 'div_yield_ttm',
    header: 'Div Yield %',
    tooltip: 'Trailing 12-month split-adjusted regular cash dividend yield',
    align: 'right',
    widthPx: 100,
    sortable: true,
    category: 'Dividends',
    format: 'percent',
  },
  sector: {
    id: 'sector',
    header: 'Sector',
    tooltip: 'Primary economic classification sector',
    align: 'left',
    widthPx: 150,
    sortable: true,
    category: 'Descriptive',
    format: 'text',
  },
  analyst_rating: {
    id: 'analyst_rating',
    header: 'Analyst Rating',
    tooltip: 'Consensus recommendation from covering Wall Street analysts',
    align: 'left',
    widthPx: 130,
    sortable: true,
    category: 'Market',
    format: 'badge',
  },
};

export type ViewMode =
  | 'overview'
  | 'performance'
  | 'technicals'
  | 'extended_hours'
  | 'forecasts'
  | 'valuation'
  | 'dividends'
  | 'profitability'
  | 'income_statement'
  | 'balance_sheet'
  | 'cash_flow'
  | 'per_share';

export const VIEW_MODE_COLUMNS: Record<ViewMode, string[]> = {
  overview: [
    'symbol',
    'price',
    'change_percent',
    'volume',
    'rel_volume',
    'market_cap',
    'pe_ttm',
    'eps_dil_ttm',
    'eps_growth_yoy',
    'div_yield_ttm',
    'sector',
    'analyst_rating',
  ],
  performance: [
    'symbol',
    'price',
    'change_percent',
    'volume',
    'market_cap',
    'sector',
  ],
  technicals: [
    'symbol',
    'price',
    'change_percent',
    'volume',
    'market_cap',
    'analyst_rating',
  ],
  extended_hours: [
    'symbol',
    'price',
    'change_percent',
    'volume',
  ],
  forecasts: [
    'symbol',
    'price',
    'market_cap',
    'analyst_rating',
  ],
  valuation: [
    'symbol',
    'price',
    'market_cap',
    'pe_ttm',
  ],
  dividends: [
    'symbol',
    'price',
    'market_cap',
    'div_yield_ttm',
  ],
  profitability: [
    'symbol',
    'price',
    'market_cap',
    'eps_dil_ttm',
  ],
  income_statement: [
    'symbol',
    'price',
    'market_cap',
    'eps_dil_ttm',
    'eps_growth_yoy',
  ],
  balance_sheet: [
    'symbol',
    'price',
    'market_cap',
  ],
  cash_flow: [
    'symbol',
    'price',
    'market_cap',
  ],
  per_share: [
    'symbol',
    'price',
    'market_cap',
    'eps_dil_ttm',
  ],
};
