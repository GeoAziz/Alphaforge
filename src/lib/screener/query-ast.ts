import { z } from 'zod';

export const AssetClassEnum = z.enum([
  'STOCKS',
  'ETFS',
  'BONDS',
  'CRYPTO_COINS',
  'CEX_PAIRS',
  'DEX_PAIRS',
  'FOREX',
]);
export type AssetClass = z.infer<typeof AssetClassEnum>;

export const UniverseContextSchema = z.object({
  assetClass: AssetClassEnum.default('STOCKS'),
  countries: z.array(z.string().length(2)).min(1).default(['US']),
  exchanges: z.array(z.string()).default(['ALL']),
  indices: z.array(z.string()).optional(),
  watchlistId: z.string().uuid().optional(),
  includeHalted: z.boolean().default(false),
});
export type UniverseContext = z.infer<typeof UniverseContextSchema>;

export const MetricRegistry = [
  // Descriptive
  'symbol', 'name', 'sector', 'industry', 'exchange', 'country',
  // Market
  'price', 'change_percent', 'change_absolute', 'volume', 'rel_volume',
  'volatility_1w', 'volatility_1m', 'beta_1y', 'analyst_rating', 'vwap',
  // Valuation
  'market_cap', 'pe_ttm', 'pe_forward', 'peg_ratio', 'price_to_sales_ttm', 'price_to_book', 'ev_to_fcf',
  // Performance
  'perf_1w', 'perf_1m', 'perf_3m', 'perf_6m', 'perf_ytd', 'perf_1y', 'perf_5y',
  // Technicals
  'rsi_14', 'sma_50', 'sma_200', 'ema_50', 'high_52w', 'low_52w',
  // Financials & Balance Sheet
  'eps_dil_ttm', 'eps_growth_yoy', 'revenue_ttm', 'revenue_growth_yoy', 'gross_profit_ttm',
  'operating_income_ttm', 'net_income_ttm', 'ebitda_ttm', 'gross_margin_ttm', 'operating_margin_ttm',
  'net_margin_ttm', 'total_assets', 'total_liabilities', 'total_debt', 'net_debt', 'cash_and_equiv',
  'operating_cf_ttm', 'free_cash_flow', 'capex_ttm', 'fcf_margin_ttm', 'fcf_per_share',
  'revenue_per_share', 'book_value_per_share', 'cash_per_share', 'roa_ttm', 'roe_ttm',
  // Dividends
  'div_yield_ttm', 'dividend_rate', 'payout_ratio_ttm', 'dividend_growth_years',
  // Extended Hours
  'pre_market_price', 'pre_market_change', 'post_market_price', 'post_market_change',
  // Forecasts
  'target_mean_price', 'target_analyst_count',
  // Specialized Multi-Asset
  'aum', 'expense_ratio', 'issuer', 'fdv', 'tvl', 'ytm', 'coupon', 'spread', 'issuer_type', 'earnings_date', 'maturity_date'
] as const;

export const MetricIdEnum = z.enum(MetricRegistry as any);
export type MetricId = z.infer<typeof MetricIdEnum>;

// Node Types
export const NumericScalarNodeSchema = z.object({
  type: z.literal('NUMERIC_SCALAR'),
  metricId: z.string(),
  operator: z.enum(['EQ', 'NEQ', 'GT', 'GTE', 'LT', 'LTE']),
  value: z.number(),
});

export const NumericRangeNodeSchema = z.object({
  type: z.literal('NUMERIC_RANGE'),
  metricId: z.string(),
  operator: z.literal('BETWEEN'),
  minValue: z.number(),
  maxValue: z.number(),
});

export const CategoricalExactNodeSchema = z.object({
  type: z.literal('CATEGORICAL_EXACT'),
  metricId: z.string(),
  operator: z.enum(['EQ', 'NEQ']),
  value: z.string(),
});

export const CategoricalSetNodeSchema = z.object({
  type: z.literal('CATEGORICAL_SET'),
  metricId: z.string(),
  operator: z.enum(['IN', 'NOT_IN']),
  values: z.array(z.string()),
});

export const HistoricalCrossNodeSchema = z.object({
  type: z.literal('HISTORICAL_CROSS'),
  metricId: z.string(),
  targetMetricId: z.string(),
  operator: z.enum(['CROSSES_ABOVE', 'CROSSES_BELOW']),
});

export const NullCheckNodeSchema = z.object({
  type: z.literal('NULL_CHECK'),
  metricId: z.string(),
  operator: z.enum(['IS_NULL', 'IS_NOT_NULL']),
});

// Backward-compatible condition schemas
export const NumericConditionSchema = z.object({
  type: z.literal('NUMERIC_CONDITION'),
  metricId: z.string(),
  operator: z.enum(['EQ', 'NEQ', 'GT', 'GTE', 'LT', 'LTE', 'BETWEEN']),
  value: z.union([z.number(), z.tuple([z.number(), z.number()])]),
});

export const CategoricalConditionSchema = z.object({
  type: z.literal('CATEGORICAL_CONDITION'),
  metricId: z.string(),
  operator: z.enum(['IN', 'NOT_IN', 'EQ', 'NEQ']),
  value: z.union([z.string(), z.array(z.string())]),
});

export const NullConditionSchema = z.object({
  type: z.literal('NULL_CONDITION'),
  metricId: z.string(),
  operator: z.enum(['IS_NULL', 'IS_NOT_NULL']),
});

export const LeafConditionSchema = z.discriminatedUnion('type', [
  NumericScalarNodeSchema,
  NumericRangeNodeSchema,
  CategoricalExactNodeSchema,
  CategoricalSetNodeSchema,
  HistoricalCrossNodeSchema,
  NullCheckNodeSchema,
  NumericConditionSchema,
  CategoricalConditionSchema,
  NullConditionSchema,
]);

export interface LogicalGroupNode {
  type: 'AND_GROUP' | 'OR_GROUP' | 'NOT_GROUP' | 'LOGICAL_GROUP';
  operator?: 'AND' | 'OR' | 'NOT';
  children?: FilterNode[];
  child?: FilterNode;
}

export type FilterNode =
  | z.infer<typeof LeafConditionSchema>
  | { type: 'AND_GROUP'; children: FilterNode[] }
  | { type: 'OR_GROUP'; children: FilterNode[] }
  | { type: 'NOT_GROUP'; child: FilterNode }
  | { type: 'LOGICAL_GROUP'; operator: 'AND' | 'OR' | 'NOT'; children: FilterNode[] };

export interface KeysetCursor {
  phase: 'VALUED' | 'NULLS';
  lastValue: string | number | null;
  lastSymbol: string;
  queryHash?: string;
}

export const ScreenerQueryRequestSchema = z.object({
  requestId: z.string().uuid().optional(),
  universe: UniverseContextSchema,
  filterTree: z.any().optional(),
  searchQuery: z.string().max(50).optional(),
  sort: z.object({
    metric: z.string(),
    direction: z.enum(['asc', 'desc']),
    nullsPlacement: z.enum(['first', 'last']).default('last'),
  }),
  cursor: z.object({
    phase: z.enum(['VALUED', 'NULLS']).default('VALUED'),
    lastValue: z.union([z.number(), z.string()]).nullable(),
    lastSymbol: z.string(),
    queryHash: z.string().optional(),
  }).optional(),
  limit: z.number().int().min(1).max(200).default(50),
  viewMode: z.string().default('overview'),
});

export type ScreenerQueryRequest = z.infer<typeof ScreenerQueryRequestSchema>;
