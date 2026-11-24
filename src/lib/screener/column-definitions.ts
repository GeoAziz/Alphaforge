// AlphaForge Canonical Screener Column Definitions
// Strictly derived from D1 Specification Baseline (71 Canonical Columns, 12 Pre-built Views)

export interface ColumnDef {
  id: string;
  canonicalId: string;
  fieldKey: string;
  header: string;
  tooltip: string;
  align: 'left' | 'right' | 'center';
  width: number;
  isSticky?: boolean;
  sortable: boolean;
  category: string;
  format: 'currency' | 'percent' | 'compact_number' | 'compact_currency' | 'number' | 'text' | 'badge' | 'date';
}

export const CANONICAL_COLUMN_MAP: Record<string, ColumnDef> = {
  "COL-SYM": {"id": "symbol", "canonicalId": "COL-SYM", "fieldKey": "symbol", "header": "Symbol", "tooltip": "Ticker symbol, company logo, and official legal entity name", "align": "left", "width": 250, "isSticky": false, "sortable": true, "category": "Descriptive", "format": "text"},
  "COL-SECTOR": {"id": "sector", "canonicalId": "COL-SECTOR", "fieldKey": "sector", "header": "Sector", "tooltip": "Macro economic industrial sector classification", "align": "left", "width": 160, "isSticky": false, "sortable": true, "category": "Descriptive", "format": "text"},
  "COL-ROA": {"id": "roa_ttm", "canonicalId": "COL-ROA", "fieldKey": "roa_ttm", "header": "Return on Assets %", "tooltip": "Net income divided by total assets (TTM)", "align": "right", "width": 105, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-ROE": {"id": "roe_ttm", "canonicalId": "COL-ROE", "fieldKey": "roe_ttm", "header": "Return on Equity %", "tooltip": "Net income divided by shareholders equity (TTM)", "align": "right", "width": 105, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-PRICE": {"id": "price", "canonicalId": "COL-PRICE", "fieldKey": "price", "header": "Price", "tooltip": "Last consolidated traded market price", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Market", "format": "currency"},
  "COL-CHG": {"id": "change_percent", "canonicalId": "COL-CHG", "fieldKey": "change_percent", "header": "Chg %", "tooltip": "Percentage change from prior official close", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Market", "format": "percent"},
  "COL-VOL": {"id": "volume", "canonicalId": "COL-VOL", "fieldKey": "volume", "header": "Vol", "tooltip": "Cumulative session consolidated share trading volume", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Market", "format": "compact_number"},
  "COL-RELVOL": {"id": "rel_volume", "canonicalId": "COL-RELVOL", "fieldKey": "rel_volume", "header": "Rel Vol", "tooltip": "Ratio of intraday volume to 30-day average volume at this time", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Market", "format": "number"},
  "COL-VOLAT1W": {"id": "volatility_1w", "canonicalId": "COL-VOLAT1W", "fieldKey": "volatility_1w", "header": "Volatility 1W", "tooltip": "1-Week annualized historical price volatility", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Market", "format": "percent"},
  "COL-VOLAT1M": {"id": "volatility_1m", "canonicalId": "COL-VOLAT1M", "fieldKey": "volatility_1m", "header": "Volatility 1M", "tooltip": "1-Month annualized historical price volatility", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Market", "format": "percent"},
  "COL-BETA1Y": {"id": "beta_1y", "canonicalId": "COL-BETA1Y", "fieldKey": "beta_1y", "header": "Beta 1Y", "tooltip": "1-Year sensitivity beta coefficient against market benchmark", "align": "right", "width": 85, "isSticky": false, "sortable": true, "category": "Market", "format": "number"},
  "COL-RATING": {"id": "analyst_rating", "canonicalId": "COL-RATING", "fieldKey": "analyst_rating", "header": "Analyst Rating", "tooltip": "Consensus analyst rating: Strong Buy, Buy, Hold, Sell", "align": "left", "width": 140, "isSticky": false, "sortable": true, "category": "Market", "format": "badge"},
  "COL-MKTCAP": {"id": "market_cap", "canonicalId": "COL-MKTCAP", "fieldKey": "market_cap", "header": "Mkt Cap", "tooltip": "Total market value of equity shares outstanding", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Valuation", "format": "compact_currency"},
  "COL-PE": {"id": "pe_ttm", "canonicalId": "COL-PE", "fieldKey": "pe_ttm", "header": "P/E", "tooltip": "Trailing twelve months Price to Earnings ratio", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Valuation", "format": "number"},
  "COL-PEFWD": {"id": "pe_forward", "canonicalId": "COL-PEFWD", "fieldKey": "pe_forward", "header": "Forward P/E", "tooltip": "Price divided by consensus forward 12-month EPS estimate", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Valuation", "format": "number"},
  "COL-PEG": {"id": "peg_ratio", "canonicalId": "COL-PEG", "fieldKey": "peg_ratio", "header": "PEG Ratio", "tooltip": "P/E ratio divided by projected earnings growth rate", "align": "right", "width": 95, "isSticky": false, "sortable": true, "category": "Valuation", "format": "number"},
  "COL-PS": {"id": "price_to_sales_ttm", "canonicalId": "COL-PS", "fieldKey": "price_to_sales_ttm", "header": "P/S (TTM)", "tooltip": "Price to Sales ratio over trailing 12 months", "align": "right", "width": 95, "isSticky": false, "sortable": true, "category": "Valuation", "format": "number"},
  "COL-PB": {"id": "price_to_book", "canonicalId": "COL-PB", "fieldKey": "price_to_book", "header": "P/B", "tooltip": "Price to Book value per share ratio", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Valuation", "format": "number"},
  "COL-COUPON": {"id": "coupon", "canonicalId": "COL-COUPON", "fieldKey": "coupon", "header": "Coupon %", "tooltip": "Annual interest payment rate on bond principal", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Bonds", "format": "percent"},
  "COL-PERF1W": {"id": "perf_1w", "canonicalId": "COL-PERF1W", "fieldKey": "perf_1w", "header": "1W %", "tooltip": "1-Week rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERF1M": {"id": "perf_1m", "canonicalId": "COL-PERF1M", "fieldKey": "perf_1m", "header": "1M %", "tooltip": "1-Month rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERF3M": {"id": "perf_3m", "canonicalId": "COL-PERF3M", "fieldKey": "perf_3m", "header": "3M %", "tooltip": "3-Month rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERF6M": {"id": "perf_6m", "canonicalId": "COL-PERF6M", "fieldKey": "perf_6m", "header": "6M %", "tooltip": "6-Month rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERFYTD": {"id": "perf_ytd", "canonicalId": "COL-PERFYTD", "fieldKey": "perf_ytd", "header": "YTD %", "tooltip": "Year-to-date total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERF1Y": {"id": "perf_1y", "canonicalId": "COL-PERF1Y", "fieldKey": "perf_1y", "header": "1Y %", "tooltip": "1-Year rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-PERF5Y": {"id": "perf_5y", "canonicalId": "COL-PERF5Y", "fieldKey": "perf_5y", "header": "5Y %", "tooltip": "5-Year rolling total price performance", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Performance", "format": "percent"},
  "COL-RSI14": {"id": "rsi_14", "canonicalId": "COL-RSI14", "fieldKey": "rsi_14", "header": "RSI (14)", "tooltip": "14-period Relative Strength Index", "align": "right", "width": 90, "isSticky": false, "sortable": true, "category": "Technicals", "format": "number"},
  "COL-SMA50": {"id": "sma_50", "canonicalId": "COL-SMA50", "fieldKey": "sma_50", "header": "SMA 50", "tooltip": "50-period Simple Moving Average price", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Technicals", "format": "currency"},
  "COL-SMA200": {"id": "sma_200", "canonicalId": "COL-SMA200", "fieldKey": "sma_200", "header": "SMA 200", "tooltip": "200-period Simple Moving Average price", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Technicals", "format": "currency"},
  "COL-HIGH52W": {"id": "high_52w", "canonicalId": "COL-HIGH52W", "fieldKey": "high_52w", "header": "52W High", "tooltip": "Highest trade price recorded over past 52 weeks", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Technicals", "format": "currency"},
  "COL-LOW52W": {"id": "low_52w", "canonicalId": "COL-LOW52W", "fieldKey": "low_52w", "header": "52W Low", "tooltip": "Lowest trade price recorded over past 52 weeks", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Technicals", "format": "currency"},
  "COL-EPS": {"id": "eps_dil_ttm", "canonicalId": "COL-EPS", "fieldKey": "eps_dil_ttm", "header": "EPS dil TTM", "tooltip": "Diluted Earnings Per Share for trailing 12 months", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Financials", "format": "currency"},
  "COL-EPSGROWTH": {"id": "eps_growth_yoy", "canonicalId": "COL-EPSGROWTH", "fieldKey": "eps_growth_yoy", "header": "EPS growth YoY", "tooltip": "YoY EPS growth rate over previous 12-month period", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-REV": {"id": "revenue_ttm", "canonicalId": "COL-REV", "fieldKey": "revenue_ttm", "header": "Revenue", "tooltip": "Total consolidated revenue trailing twelve months", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Financials", "format": "compact_currency"},
  "COL-REVGROWTH": {"id": "revenue_growth_yoy", "canonicalId": "COL-REVGROWTH", "fieldKey": "revenue_growth_yoy", "header": "Revenue Growth YoY", "tooltip": "YoY Revenue growth rate over previous 12-month period", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-GROSSPROF": {"id": "gross_profit_ttm", "canonicalId": "COL-GROSSPROF", "fieldKey": "gross_profit_ttm", "header": "Gross Profit", "tooltip": "Revenue minus Cost of Goods Sold", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Financials", "format": "compact_currency"},
  "COL-OPINC": {"id": "operating_income_ttm", "canonicalId": "COL-OPINC", "fieldKey": "operating_income_ttm", "header": "Operating Income", "tooltip": "Earnings before interest and taxes (EBIT)", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Financials", "format": "compact_currency"},
  "COL-NETINC": {"id": "net_income_ttm", "canonicalId": "COL-NETINC", "fieldKey": "net_income_ttm", "header": "Net Income", "tooltip": "Consolidated net profit attributable to shareholders", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Financials", "format": "compact_currency"},
  "COL-EBITDA": {"id": "ebitda_ttm", "canonicalId": "COL-EBITDA", "fieldKey": "ebitda_ttm", "header": "EBITDA", "tooltip": "Earnings before interest, taxes, depreciation, and amortization", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Financials", "format": "compact_currency"},
  "COL-GROSSMARG": {"id": "gross_margin_ttm", "canonicalId": "COL-GROSSMARG", "fieldKey": "gross_margin_ttm", "header": "Gross Margin %", "tooltip": "Gross profit divided by revenue", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-OPMARG": {"id": "operating_margin_ttm", "canonicalId": "COL-OPMARG", "fieldKey": "operating_margin_ttm", "header": "Operating Margin %", "tooltip": "Operating income divided by revenue", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-NETMARG": {"id": "net_margin_ttm", "canonicalId": "COL-NETMARG", "fieldKey": "net_margin_ttm", "header": "Net Margin %", "tooltip": "Net income divided by revenue", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Financials", "format": "percent"},
  "COL-ASSETS": {"id": "total_assets", "canonicalId": "COL-ASSETS", "fieldKey": "total_assets", "header": "Total Assets", "tooltip": "Sum of all current and non-current balance sheet assets", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Balance Sheet", "format": "compact_currency"},
  "COL-LIAB": {"id": "total_liabilities", "canonicalId": "COL-LIAB", "fieldKey": "total_liabilities", "header": "Total Liabilities", "tooltip": "Sum of all current and long-term liabilities", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Balance Sheet", "format": "compact_currency"},
  "COL-DEBT": {"id": "total_debt", "canonicalId": "COL-DEBT", "fieldKey": "total_debt", "header": "Total Debt", "tooltip": "Total short-term notes and long-term borrowing", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Balance Sheet", "format": "compact_currency"},
  "COL-NETDEBT": {"id": "net_debt", "canonicalId": "COL-NETDEBT", "fieldKey": "net_debt", "header": "Net Debt", "tooltip": "Total debt minus cash and liquid equivalents", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Balance Sheet", "format": "compact_currency"},
  "COL-CASH": {"id": "cash_and_equiv", "canonicalId": "COL-CASH", "fieldKey": "cash_and_equiv", "header": "Cash & Equiv", "tooltip": "Cash, bank balances, and short-term liquid investments", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Balance Sheet", "format": "compact_currency"},
  "COL-OPCF": {"id": "operating_cf_ttm", "canonicalId": "COL-OPCF", "fieldKey": "operating_cf_ttm", "header": "Operating Cash Flow", "tooltip": "Cash generated from normal business operating activities", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Cash Flow", "format": "compact_currency"},
  "COL-FCF": {"id": "free_cash_flow", "canonicalId": "COL-FCF", "fieldKey": "free_cash_flow", "header": "Free Cash Flow", "tooltip": "Operating cash flow minus Capital Expenditures", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Cash Flow", "format": "compact_currency"},
  "COL-CAPEX": {"id": "capex_ttm", "canonicalId": "COL-CAPEX", "fieldKey": "capex_ttm", "header": "CapEx", "tooltip": "Capital expenditures on plant, property, and equipment", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Cash Flow", "format": "compact_currency"},
  "COL-DIVYIELD": {"id": "div_yield_ttm", "canonicalId": "COL-DIVYIELD", "fieldKey": "div_yield_ttm", "header": "Div Yield % TTM", "tooltip": "Trailing annual dividend payout divided by current share price", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Dividends", "format": "percent"},
  "COL-DIVRATE": {"id": "dividend_rate", "canonicalId": "COL-DIVRATE", "fieldKey": "dividend_rate", "header": "Annual Dividend Rate", "tooltip": "Annualized dividend payout dollar amount per share", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Dividends", "format": "currency"},
  "COL-PAYOUTRATIO": {"id": "payout_ratio_ttm", "canonicalId": "COL-PAYOUTRATIO", "fieldKey": "payout_ratio_ttm", "header": "Payout Ratio %", "tooltip": "Percentage of earnings paid out as dividends to shareholders", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Dividends", "format": "percent"},
  "COL-DIVYEARS": {"id": "dividend_growth_years", "canonicalId": "COL-DIVYEARS", "fieldKey": "dividend_growth_years", "header": "Consecutive Payout Years", "tooltip": "Number of consecutive years company has paid dividends", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Dividends", "format": "number"},
  "COL-PREPRICE": {"id": "pre_market_price", "canonicalId": "COL-PREPRICE", "fieldKey": "pre_market_price", "header": "Pre-Market Price", "tooltip": "Traded price during active morning pre-market session", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Extended Hours", "format": "currency"},
  "COL-PRECHG": {"id": "pre_market_change", "canonicalId": "COL-PRECHG", "fieldKey": "pre_market_change", "header": "Pre-Market Chg %", "tooltip": "Percentage price delta during pre-market session", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Extended Hours", "format": "percent"},
  "COL-POSTPRICE": {"id": "post_market_price", "canonicalId": "COL-POSTPRICE", "fieldKey": "post_market_price", "header": "Post-Market Price", "tooltip": "Traded price during active evening post-market session", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Extended Hours", "format": "currency"},
  "COL-POSTCHG": {"id": "post_market_change", "canonicalId": "COL-POSTCHG", "fieldKey": "post_market_change", "header": "Post-Market Chg %", "tooltip": "Percentage price delta during post-market session", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Extended Hours", "format": "percent"},
  "COL-TARGETMEAN": {"id": "target_mean_price", "canonicalId": "COL-TARGETMEAN", "fieldKey": "target_mean_price", "header": "Target Mean Price", "tooltip": "Consensus 12-month analyst price target mean", "align": "right", "width": 125, "isSticky": false, "sortable": true, "category": "Forecasts", "format": "currency"},
  "COL-TARGETCOUNT": {"id": "target_analyst_count", "canonicalId": "COL-TARGETCOUNT", "fieldKey": "target_analyst_count", "header": "Analyst Count", "tooltip": "Number of Wall Street analysts covering the equity", "align": "right", "width": 100, "isSticky": false, "sortable": true, "category": "Forecasts", "format": "number"},
  "COL-REVPS": {"id": "revenue_per_share", "canonicalId": "COL-REVPS", "fieldKey": "revenue_per_share", "header": "Revenue Per Share", "tooltip": "Total revenue divided by diluted shares outstanding", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Per Share", "format": "currency"},
  "COL-FCFPS": {"id": "fcf_per_share", "canonicalId": "COL-FCFPS", "fieldKey": "fcf_per_share", "header": "FCF Per Share", "tooltip": "Free cash flow divided by diluted shares outstanding", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Per Share", "format": "currency"},
  "COL-BOOKPS": {"id": "book_value_per_share", "canonicalId": "COL-BOOKPS", "fieldKey": "book_value_per_share", "header": "Book Value Per Share", "tooltip": "Total common equity divided by shares outstanding", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Per Share", "format": "currency"},
  "COL-CASHPS": {"id": "cash_per_share", "canonicalId": "COL-CASHPS", "fieldKey": "cash_per_share", "header": "Cash Per Share", "tooltip": "Total cash equivalents divided by shares outstanding", "align": "right", "width": 120, "isSticky": false, "sortable": true, "category": "Per Share", "format": "currency"},
  "COL-FCFMARG": {"id": "fcf_margin_ttm", "canonicalId": "COL-FCFMARG", "fieldKey": "fcf_margin_ttm", "header": "FCF Margin %", "tooltip": "Free cash flow divided by revenue", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Cash Flow", "format": "percent"},
  "COL-AUM": {"id": "aum", "canonicalId": "COL-AUM", "fieldKey": "aum", "header": "AUM", "tooltip": "Total fund assets under management", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Funds", "format": "compact_currency"},
  "COL-EXPRATIO": {"id": "expense_ratio", "canonicalId": "COL-EXPRATIO", "fieldKey": "expense_ratio", "header": "Expense Ratio %", "tooltip": "Annual fund management and operating fee percentage", "align": "right", "width": 110, "isSticky": false, "sortable": true, "category": "Funds", "format": "percent"},
  "COL-ISSUER": {"id": "issuer", "canonicalId": "COL-ISSUER", "fieldKey": "issuer", "header": "Issuer", "tooltip": "Fund sponsor/management company name", "align": "left", "width": 160, "isSticky": false, "sortable": true, "category": "Funds", "format": "text"},
  "COL-FDV": {"id": "fdv", "canonicalId": "COL-FDV", "fieldKey": "fdv", "header": "FDV", "tooltip": "Fully Diluted Valuation based on max supply", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Crypto", "format": "compact_currency"},
  "COL-TVL": {"id": "tvl", "canonicalId": "COL-TVL", "fieldKey": "tvl", "header": "Liquidity (TVL)", "tooltip": "Total Value Locked in smart contract pool", "align": "right", "width": 140, "isSticky": false, "sortable": true, "category": "Crypto", "format": "compact_currency"},
  "COL-YTM": {"id": "ytm", "canonicalId": "COL-YTM", "fieldKey": "ytm", "header": "Yield to Maturity", "tooltip": "Total annualized return expected on bond held to maturity", "align": "right", "width": 130, "isSticky": false, "sortable": true, "category": "Bonds", "format": "percent"},
};

// 12 Pre-built Views from D1 view-registry.csv (91 Total Placements)
export const VIEW_MODE_COLUMNS: Record<string, ColumnDef[]> = {
  "overview": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-VOL"],
    CANONICAL_COLUMN_MAP["COL-RELVOL"],
    CANONICAL_COLUMN_MAP["COL-MKTCAP"],
    CANONICAL_COLUMN_MAP["COL-PE"],
    CANONICAL_COLUMN_MAP["COL-EPS"],
    CANONICAL_COLUMN_MAP["COL-EPSGROWTH"],
    CANONICAL_COLUMN_MAP["COL-DIVYIELD"],
    CANONICAL_COLUMN_MAP["COL-SECTOR"]
  ],
  "VIEW-01": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-VOL"],
    CANONICAL_COLUMN_MAP["COL-RELVOL"],
    CANONICAL_COLUMN_MAP["COL-MKTCAP"],
    CANONICAL_COLUMN_MAP["COL-PE"],
    CANONICAL_COLUMN_MAP["COL-EPS"],
    CANONICAL_COLUMN_MAP["COL-EPSGROWTH"],
    CANONICAL_COLUMN_MAP["COL-DIVYIELD"],
    CANONICAL_COLUMN_MAP["COL-SECTOR"]
  ],
  "performance": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-PERF1W"],
    CANONICAL_COLUMN_MAP["COL-PERF1M"],
    CANONICAL_COLUMN_MAP["COL-PERF3M"],
    CANONICAL_COLUMN_MAP["COL-PERF6M"],
    CANONICAL_COLUMN_MAP["COL-PERFYTD"],
    CANONICAL_COLUMN_MAP["COL-PERF1Y"],
    CANONICAL_COLUMN_MAP["COL-PERF5Y"],
    CANONICAL_COLUMN_MAP["COL-VOLAT1M"],
    CANONICAL_COLUMN_MAP["COL-BETA1Y"]
  ],
  "VIEW-02": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-PERF1W"],
    CANONICAL_COLUMN_MAP["COL-PERF1M"],
    CANONICAL_COLUMN_MAP["COL-PERF3M"],
    CANONICAL_COLUMN_MAP["COL-PERF6M"],
    CANONICAL_COLUMN_MAP["COL-PERFYTD"],
    CANONICAL_COLUMN_MAP["COL-PERF1Y"],
    CANONICAL_COLUMN_MAP["COL-PERF5Y"],
    CANONICAL_COLUMN_MAP["COL-VOLAT1M"],
    CANONICAL_COLUMN_MAP["COL-BETA1Y"]
  ],
  "technicals": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-RSI14"],
    CANONICAL_COLUMN_MAP["COL-SMA50"],
    CANONICAL_COLUMN_MAP["COL-SMA200"],
    CANONICAL_COLUMN_MAP["COL-HIGH52W"],
    CANONICAL_COLUMN_MAP["COL-LOW52W"],
    CANONICAL_COLUMN_MAP["COL-RELVOL"],
    CANONICAL_COLUMN_MAP["COL-RATING"]
  ],
  "VIEW-03": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-RSI14"],
    CANONICAL_COLUMN_MAP["COL-SMA50"],
    CANONICAL_COLUMN_MAP["COL-SMA200"],
    CANONICAL_COLUMN_MAP["COL-HIGH52W"],
    CANONICAL_COLUMN_MAP["COL-LOW52W"],
    CANONICAL_COLUMN_MAP["COL-RELVOL"],
    CANONICAL_COLUMN_MAP["COL-RATING"]
  ],
  "extended_hours": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-PREPRICE"],
    CANONICAL_COLUMN_MAP["COL-PRECHG"],
    CANONICAL_COLUMN_MAP["COL-POSTPRICE"],
    CANONICAL_COLUMN_MAP["COL-POSTCHG"]
  ],
  "VIEW-04": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-CHG"],
    CANONICAL_COLUMN_MAP["COL-PREPRICE"],
    CANONICAL_COLUMN_MAP["COL-PRECHG"],
    CANONICAL_COLUMN_MAP["COL-POSTPRICE"],
    CANONICAL_COLUMN_MAP["COL-POSTCHG"]
  ],
  "forecasts": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-RATING"],
    CANONICAL_COLUMN_MAP["COL-TARGETMEAN"],
    CANONICAL_COLUMN_MAP["COL-TARGETCOUNT"],
    CANONICAL_COLUMN_MAP["COL-PEFWD"]
  ],
  "VIEW-05": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-RATING"],
    CANONICAL_COLUMN_MAP["COL-TARGETMEAN"],
    CANONICAL_COLUMN_MAP["COL-TARGETCOUNT"],
    CANONICAL_COLUMN_MAP["COL-PEFWD"]
  ],
  "valuation": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-MKTCAP"],
    CANONICAL_COLUMN_MAP["COL-PE"],
    CANONICAL_COLUMN_MAP["COL-PEFWD"],
    CANONICAL_COLUMN_MAP["COL-PEG"],
    CANONICAL_COLUMN_MAP["COL-PS"],
    CANONICAL_COLUMN_MAP["COL-PB"]
  ],
  "VIEW-06": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-MKTCAP"],
    CANONICAL_COLUMN_MAP["COL-PE"],
    CANONICAL_COLUMN_MAP["COL-PEFWD"],
    CANONICAL_COLUMN_MAP["COL-PEG"],
    CANONICAL_COLUMN_MAP["COL-PS"],
    CANONICAL_COLUMN_MAP["COL-PB"]
  ],
  "dividends": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-DIVYIELD"],
    CANONICAL_COLUMN_MAP["COL-DIVRATE"],
    CANONICAL_COLUMN_MAP["COL-PAYOUTRATIO"],
    CANONICAL_COLUMN_MAP["COL-DIVYEARS"]
  ],
  "VIEW-07": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-PRICE"],
    CANONICAL_COLUMN_MAP["COL-DIVYIELD"],
    CANONICAL_COLUMN_MAP["COL-DIVRATE"],
    CANONICAL_COLUMN_MAP["COL-PAYOUTRATIO"],
    CANONICAL_COLUMN_MAP["COL-DIVYEARS"]
  ],
  "profitability": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-GROSSMARG"],
    CANONICAL_COLUMN_MAP["COL-OPMARG"],
    CANONICAL_COLUMN_MAP["COL-NETMARG"],
    CANONICAL_COLUMN_MAP["COL-ROA"],
    CANONICAL_COLUMN_MAP["COL-ROE"]
  ],
  "VIEW-08": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-GROSSMARG"],
    CANONICAL_COLUMN_MAP["COL-OPMARG"],
    CANONICAL_COLUMN_MAP["COL-NETMARG"],
    CANONICAL_COLUMN_MAP["COL-ROA"],
    CANONICAL_COLUMN_MAP["COL-ROE"]
  ],
  "income_statement": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-REV"],
    CANONICAL_COLUMN_MAP["COL-REVGROWTH"],
    CANONICAL_COLUMN_MAP["COL-GROSSPROF"],
    CANONICAL_COLUMN_MAP["COL-OPINC"],
    CANONICAL_COLUMN_MAP["COL-NETINC"],
    CANONICAL_COLUMN_MAP["COL-EBITDA"]
  ],
  "VIEW-09": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-REV"],
    CANONICAL_COLUMN_MAP["COL-REVGROWTH"],
    CANONICAL_COLUMN_MAP["COL-GROSSPROF"],
    CANONICAL_COLUMN_MAP["COL-OPINC"],
    CANONICAL_COLUMN_MAP["COL-NETINC"],
    CANONICAL_COLUMN_MAP["COL-EBITDA"]
  ],
  "balance_sheet": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-ASSETS"],
    CANONICAL_COLUMN_MAP["COL-LIAB"],
    CANONICAL_COLUMN_MAP["COL-DEBT"],
    CANONICAL_COLUMN_MAP["COL-NETDEBT"],
    CANONICAL_COLUMN_MAP["COL-CASH"]
  ],
  "VIEW-10": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-ASSETS"],
    CANONICAL_COLUMN_MAP["COL-LIAB"],
    CANONICAL_COLUMN_MAP["COL-DEBT"],
    CANONICAL_COLUMN_MAP["COL-NETDEBT"],
    CANONICAL_COLUMN_MAP["COL-CASH"]
  ],
  "cash_flow": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-OPCF"],
    CANONICAL_COLUMN_MAP["COL-FCF"],
    CANONICAL_COLUMN_MAP["COL-CAPEX"],
    CANONICAL_COLUMN_MAP["COL-FCFMARG"],
    CANONICAL_COLUMN_MAP["COL-FCFPS"]
  ],
  "VIEW-11": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-OPCF"],
    CANONICAL_COLUMN_MAP["COL-FCF"],
    CANONICAL_COLUMN_MAP["COL-CAPEX"],
    CANONICAL_COLUMN_MAP["COL-FCFMARG"],
    CANONICAL_COLUMN_MAP["COL-FCFPS"]
  ],
  "per_share": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-EPS"],
    CANONICAL_COLUMN_MAP["COL-REVPS"],
    CANONICAL_COLUMN_MAP["COL-FCFPS"],
    CANONICAL_COLUMN_MAP["COL-BOOKPS"],
    CANONICAL_COLUMN_MAP["COL-CASHPS"]
  ],
  "VIEW-12": [
    CANONICAL_COLUMN_MAP["COL-SYM"],
    CANONICAL_COLUMN_MAP["COL-EPS"],
    CANONICAL_COLUMN_MAP["COL-REVPS"],
    CANONICAL_COLUMN_MAP["COL-FCFPS"],
    CANONICAL_COLUMN_MAP["COL-BOOKPS"],
    CANONICAL_COLUMN_MAP["COL-CASHPS"]
  ],
};

export const VIEW_MODE_TABS = [
  { id: "overview", viewId: "VIEW-01", label: "Overview" },
  { id: "performance", viewId: "VIEW-02", label: "Performance" },
  { id: "technicals", viewId: "VIEW-03", label: "Technicals" },
  { id: "extended_hours", viewId: "VIEW-04", label: "Extended hours" },
  { id: "forecasts", viewId: "VIEW-05", label: "Forecasts" },
  { id: "valuation", viewId: "VIEW-06", label: "Valuation" },
  { id: "dividends", viewId: "VIEW-07", label: "Dividends" },
  { id: "profitability", viewId: "VIEW-08", label: "Profitability" },
  { id: "income_statement", viewId: "VIEW-09", label: "Income statement" },
  { id: "balance_sheet", viewId: "VIEW-10", label: "Balance sheet" },
  { id: "cash_flow", viewId: "VIEW-11", label: "Cash flow" },
  { id: "per_share", viewId: "VIEW-12", label: "Per share" },
];
