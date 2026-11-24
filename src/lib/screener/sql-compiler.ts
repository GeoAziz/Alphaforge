import { FilterNode, ScreenerQueryRequest, KeysetCursor } from './query-ast';

export interface SqlCompilationResult {
  sql: string;
  params: any[];
}

/**
 * Maps metric IDs to safe database column names
 */
const ALLOWED_METRIC_COLUMNS: Record<string, string> = {
  // Descriptive
  symbol: 'symbol',
  name: 'name',
  sector: 'sector',
  industry: 'industry',
  exchange: 'exchange',
  country: 'country',
  
  // Market
  price: 'price',
  change_percent: 'change_percent',
  change_absolute: 'change_absolute',
  volume: 'volume',
  rel_volume: 'rel_volume',
  volatility_1w: 'volatility_1w',
  volatility_1m: 'volatility_1m',
  beta_1y: 'beta_1y',
  analyst_rating: 'analyst_rating',
  vwap: 'vwap',

  // Valuation
  market_cap: 'market_cap',
  pe_ttm: 'pe_ttm',
  pe_forward: 'pe_forward',
  peg_ratio: 'peg_ratio',
  price_to_sales_ttm: 'price_to_sales_ttm',
  price_to_book: 'price_to_book',
  ev_to_fcf: 'ev_to_fcf',

  // Performance
  perf_1w: 'perf_1w',
  perf_1m: 'perf_1m',
  perf_3m: 'perf_3m',
  perf_6m: 'perf_6m',
  perf_ytd: 'perf_ytd',
  perf_1y: 'perf_1y',
  perf_5y: 'perf_5y',

  // Technicals
  rsi_14: 'rsi_14',
  sma_50: 'sma_50',
  sma_200: 'sma_200',
  ema_50: 'ema_50',
  high_52w: 'high_52w',
  low_52w: 'low_52w',

  // Financials
  eps_dil_ttm: 'eps_dil_ttm',
  eps_growth_yoy: 'eps_growth_yoy',
  revenue_ttm: 'revenue_ttm',
  revenue_growth_yoy: 'revenue_growth_yoy',
  gross_profit_ttm: 'gross_profit_ttm',
  operating_income_ttm: 'operating_income_ttm',
  net_income_ttm: 'net_income_ttm',
  ebitda_ttm: 'ebitda_ttm',
  gross_margin_ttm: 'gross_margin_ttm',
  operating_margin_ttm: 'operating_margin_ttm',
  net_margin_ttm: 'net_margin_ttm',
  total_assets: 'total_assets',
  total_liabilities: 'total_liabilities',
  total_debt: 'total_debt',
  net_debt: 'net_debt',
  cash_and_equiv: 'cash_and_equiv',
  operating_cf_ttm: 'operating_cf_ttm',
  free_cash_flow: 'free_cash_flow',
  capex_ttm: 'capex_ttm',
  fcf_margin_ttm: 'fcf_margin_ttm',
  fcf_per_share: 'fcf_per_share',
  revenue_per_share: 'revenue_per_share',
  book_value_per_share: 'book_value_per_share',
  cash_per_share: 'cash_per_share',
  roa_ttm: 'roa_ttm',
  roe_ttm: 'roe_ttm',

  // Dividends
  div_yield_ttm: 'div_yield_ttm',
  dividend_rate: 'dividend_rate',
  payout_ratio_ttm: 'payout_ratio_ttm',
  dividend_growth_years: 'dividend_growth_years',

  // Extended Hours
  pre_market_price: 'pre_market_price',
  pre_market_change: 'pre_market_change',
  post_market_price: 'post_market_price',
  post_market_change: 'post_market_change',

  // Forecasts
  target_mean_price: 'target_mean_price',
  target_analyst_count: 'target_analyst_count',

  // Specialized Multi-Asset
  aum: 'aum',
  expense_ratio: 'expense_ratio',
  issuer: 'issuer',
  fdv: 'fdv',
  tvl: 'tvl',
  ytm: 'ytm',
  coupon: 'coupon',
  spread: 'spread',
  issuer_type: 'issuer_type',
  earnings_date: 'earnings_date',
  maturity_date: 'maturity_date',
};

/**
 * Compiles a single FilterNode into an SQL condition with parameterized inputs
 */
export function compileFilterNode(node: FilterNode, params: any[]): string {
  switch (node.type) {
    case 'AND_GROUP': {
      if (node.children.length === 0) return 'TRUE';
      const clauses = node.children.map(child => compileFilterNode(child, params));
      return `(${clauses.join(' AND ')})`;
    }

    case 'OR_GROUP': {
      if (node.children.length === 0) return 'FALSE';
      const clauses = node.children.map(child => compileFilterNode(child, params));
      return `(${clauses.join(' OR ')})`;
    }

    case 'NOT_GROUP': {
      const inner = compileFilterNode(node.child, params);
      return `(NOT ${inner})`;
    }

    case 'LOGICAL_GROUP': {
      if (node.operator === 'NOT') {
        const child = node.children[0];
        if (!child) return 'TRUE';
        const inner = compileFilterNode(child, params);
        return `(NOT ${inner})`;
      }
      if (node.children.length === 0) return node.operator === 'AND' ? 'TRUE' : 'FALSE';
      const clauses = node.children.map(child => compileFilterNode(child, params));
      return `(${clauses.join(` ${node.operator} `)})`;
    }

    case 'NUMERIC_SCALAR': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      params.push(node.value);
      const paramIdx = `$${params.length}`;

      const opMap: Record<string, string> = {
        EQ: '=',
        NEQ: '!=',
        GT: '>',
        GTE: '>=',
        LT: '<',
        LTE: '<=',
      };
      const sqlOp = opMap[node.operator] || '=';
      return `(${col} IS NOT NULL AND ${col} ${sqlOp} ${paramIdx})`;
    }

    case 'NUMERIC_RANGE': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      params.push(node.minValue);
      const minParam = `$${params.length}`;
      params.push(node.maxValue);
      const maxParam = `$${params.length}`;
      return `(${col} IS NOT NULL AND ${col} BETWEEN ${minParam} AND ${maxParam})`;
    }

    case 'NUMERIC_CONDITION': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      if (node.operator === 'BETWEEN' && Array.isArray(node.value)) {
        params.push(node.value[0]);
        const minParam = `$${params.length}`;
        params.push(node.value[1]);
        const maxParam = `$${params.length}`;
        return `(${col} IS NOT NULL AND ${col} BETWEEN ${minParam} AND ${maxParam})`;
      }
      params.push(node.value);
      const paramIdx = `$${params.length}`;
      const opMap: Record<string, string> = {
        EQ: '=',
        NEQ: '!=',
        GT: '>',
        GTE: '>=',
        LT: '<',
        LTE: '<=',
      };
      const sqlOp = opMap[node.operator] || '=';
      return `(${col} IS NOT NULL AND ${col} ${sqlOp} ${paramIdx})`;
    }

    case 'CATEGORICAL_EXACT': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      params.push(node.value);
      const paramIdx = `$${params.length}`;
      const sqlOp = node.operator === 'NEQ' ? '!=' : '=';
      return `(${col} IS NOT NULL AND ${col} ${sqlOp} ${paramIdx})`;
    }

    case 'CATEGORICAL_SET': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      params.push(node.values);
      const paramIdx = `$${params.length}`;
      const sqlOp = node.operator === 'NOT_IN' ? 'NOT IN' : 'IN';
      return `(${col} IS NOT NULL AND ${col} ${sqlOp} (SELECT unnest(${paramIdx}::text[])))`;
    }

    case 'CATEGORICAL_CONDITION': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      if (Array.isArray(node.value)) {
        params.push(node.value);
        const paramIdx = `$${params.length}`;
        const sqlOp = node.operator === 'NOT_IN' ? 'NOT IN' : 'IN';
        return `(${col} IS NOT NULL AND ${col} ${sqlOp} (SELECT unnest(${paramIdx}::text[])))`;
      }
      params.push(node.value);
      const paramIdx = `$${params.length}`;
      const sqlOp = node.operator === 'NEQ' ? '!=' : '=';
      return `(${col} IS NOT NULL AND ${col} ${sqlOp} ${paramIdx})`;
    }

    case 'HISTORICAL_CROSS': {
      const colA = ALLOWED_METRIC_COLUMNS[node.metricId];
      const colB = ALLOWED_METRIC_COLUMNS[node.targetMetricId];
      if (!colA || !colB) throw new Error('Disallowed metric in historical cross query');
      if (node.operator === 'CROSSES_ABOVE') {
        return `(${colA} > ${colB} AND prev_${colA} <= prev_${colB})`;
      } else {
        return `(${colA} < ${colB} AND prev_${colA} >= prev_${colB})`;
      }
    }

    case 'NULL_CHECK':
    case 'NULL_CONDITION': {
      const col = ALLOWED_METRIC_COLUMNS[node.metricId];
      if (!col) throw new Error(`Unknown or disallowed metric in query: ${node.metricId}`);
      return node.operator === 'IS_NULL' ? `(${col} IS NULL)` : `(${col} IS NOT NULL)`;
    }

    default:
      return 'TRUE';
  }
}

/**
 * Compiles a full ScreenerQueryRequest into a safe, parameterized SQL query
 * with two-phase keyset cursor pagination and NULLS LAST sorting.
 */
export function compileScreenerQuery(req: ScreenerQueryRequest): SqlCompilationResult {
  const params: any[] = [];
  const whereClauses: string[] = ['is_active = TRUE'];

  // 1. Universe Constraints
  if (req.universe.countries && req.universe.countries.length > 0) {
    params.push(req.universe.countries);
    whereClauses.push(`country = ANY($${params.length}::text[])`);
  }

  if (req.universe.exchanges && !req.universe.exchanges.includes('ALL')) {
    params.push(req.universe.exchanges);
    whereClauses.push(`exchange = ANY($${params.length}::text[])`);
  }

  if (!req.universe.includeHalted) {
    whereClauses.push(`trading_status != 'HALTED'`);
  }

  // 2. Search Query (Symbol or Name prefix)
  if (req.searchQuery && req.searchQuery.trim().length > 0) {
    params.push(`${req.searchQuery.trim().toUpperCase()}%`);
    const searchParam = `$${params.length}`;
    whereClauses.push(`(symbol LIKE ${searchParam} OR UPPER(name) LIKE ${searchParam})`);
  }

  // 3. User Filter Tree
  if (req.filterTree) {
    const filterSql = compileFilterNode(req.filterTree, params);
    whereClauses.push(filterSql);
  }

  // 4. Sort Column Validation
  const sortCol = ALLOWED_METRIC_COLUMNS[req.sort.metric] || 'market_cap';
  const sortDir = req.sort.direction === 'asc' ? 'ASC' : 'DESC';

  // 5. Two-Phase Keyset Cursor Pagination
  if (req.cursor) {
    const { phase, lastValue, lastSymbol } = req.cursor;

    if (phase === 'VALUED' && lastValue != null) {
      params.push(lastValue);
      const valParam = `$${params.length}`;
      params.push(lastSymbol);
      const symParam = `$${params.length}`;

      if (sortDir === 'DESC') {
        whereClauses.push(`(
          (${sortCol} < ${valParam}) 
          OR (${sortCol} = ${valParam} AND symbol > ${symParam})
          OR (${sortCol} IS NULL)
        )`);
      } else {
        whereClauses.push(`(
          (${sortCol} > ${valParam}) 
          OR (${sortCol} = ${valParam} AND symbol > ${symParam})
          OR (${sortCol} IS NULL)
        )`);
      }
    } else if (phase === 'NULLS') {
      params.push(lastSymbol);
      const symParam = `$${params.length}`;
      whereClauses.push(`(${sortCol} IS NULL AND symbol > ${symParam})`);
    }
  }

  // 6. Limit
  params.push(req.limit);
  const limitParam = `$${params.length}`;

  const sql = `
SELECT 
  id, symbol, name, exchange, country, sector,
  price, change_percent, change_absolute, volume, rel_volume,
  market_cap, pe_ttm, eps_dil_ttm, eps_growth_yoy, div_yield_ttm,
  analyst_rating, trading_status, data_tier, updated_at
FROM screener_instruments_view
WHERE ${whereClauses.join(' AND ')}
ORDER BY 
  CASE WHEN ${sortCol} IS NULL THEN 1 ELSE 0 END ASC,
  ${sortCol} ${sortDir},
  symbol ASC
LIMIT ${limitParam};
  `.trim();

  return { sql, params };
}
