'use client';

import React, { useState, useMemo } from 'react';
import { Search, X, Check, Filter, TrendingUp, BarChart2, DollarSign, Calendar, Sliders } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CANONICAL_COLUMN_MAP, ColumnDef } from '@/lib/screener/column-definitions';

export interface FilterMetricOption {
  metricId: string;
  fieldKey: string;
  label: string;
  category: 'Descriptive' | 'Financials' | 'Technicals' | 'Valuation' | 'Dividends' | 'Market';
  dataType: 'Numeric' | 'Percentage' | 'Categorical' | 'Date';
  description: string;
}

export const ALL_FILTER_METRICS: FilterMetricOption[] = [
  // Valuation
  { metricId: 'FLT-MKTCAP', fieldKey: 'market_cap', label: 'Market capitalization', category: 'Valuation', dataType: 'Numeric', description: 'Total dollar value of all outstanding shares' },
  { metricId: 'FLT-PE', fieldKey: 'pe_ttm', label: 'P/E ratio (TTM)', category: 'Valuation', dataType: 'Numeric', description: 'Price divided by trailing 12M earnings' },
  { metricId: 'FLT-PEFWD', fieldKey: 'pe_forward', label: 'Forward P/E ratio', category: 'Valuation', dataType: 'Numeric', description: 'Price divided by next 12M forecasted earnings' },
  { metricId: 'FLT-PEG', fieldKey: 'peg_ratio', label: 'PEG ratio', category: 'Valuation', dataType: 'Numeric', description: 'P/E ratio divided by projected earnings growth rate' },
  { metricId: 'FLT-PS', fieldKey: 'price_to_sales_ttm', label: 'Price to sales (TTM)', category: 'Valuation', dataType: 'Numeric', description: 'Market cap divided by trailing 12M revenue' },
  { metricId: 'FLT-PB', fieldKey: 'price_to_book', label: 'Price to book', category: 'Valuation', dataType: 'Numeric', description: 'Price per share divided by book value per share' },
  { metricId: 'FLT-EVFCF', fieldKey: 'ev_to_fcf', label: 'Enterprise Value to FCF', category: 'Valuation', dataType: 'Numeric', description: 'EV divided by trailing free cash flow' },

  // Market
  { metricId: 'FLT-PRICE', fieldKey: 'price', label: 'Last Price', category: 'Market', dataType: 'Numeric', description: 'Current session trade execution price' },
  { metricId: 'FLT-CHG1D', fieldKey: 'change_percent', label: 'Price Change 1D %', category: 'Market', dataType: 'Percentage', description: 'Session price change from previous close' },
  { metricId: 'FLT-VOL', fieldKey: 'volume', label: 'Trading Volume', category: 'Market', dataType: 'Numeric', description: 'Total shares/contracts traded in session' },
  { metricId: 'FLT-RELVOL', fieldKey: 'rel_volume', label: 'Relative Volume', category: 'Market', dataType: 'Numeric', description: 'Session volume vs 10-day historical average' },
  { metricId: 'FLT-VOLAT1W', fieldKey: 'volatility_1w', label: '1-Week Volatility %', category: 'Market', dataType: 'Percentage', description: 'Annualized price standard deviation over 1 week' },
  { metricId: 'FLT-VOLAT1M', fieldKey: 'volatility_1m', label: '1-Month Volatility %', category: 'Market', dataType: 'Percentage', description: 'Annualized price standard deviation over 1 month' },
  { metricId: 'FLT-BETA1Y', fieldKey: 'beta_1y', label: 'Beta (1-Year)', category: 'Market', dataType: 'Numeric', description: 'Price sensitivity relative to S&P 500 index' },

  // Performance
  { metricId: 'FLT-PERF1W', fieldKey: 'perf_1w', label: 'Performance 1-Week %', category: 'Market', dataType: 'Percentage', description: 'Return over trailing 5 trading days' },
  { metricId: 'FLT-PERF1M', fieldKey: 'perf_1m', label: 'Performance 1-Month %', category: 'Market', dataType: 'Percentage', description: 'Return over trailing 1 calendar month' },
  { metricId: 'FLT-PERF3M', fieldKey: 'perf_3m', label: 'Performance 3-Month %', category: 'Market', dataType: 'Percentage', description: 'Return over trailing 3 calendar months' },
  { metricId: 'FLT-PERF6M', fieldKey: 'perf_6m', label: 'Performance 6-Month %', category: 'Market', dataType: 'Percentage', description: 'Return over trailing 6 calendar months' },
  { metricId: 'FLT-PERFYTD', fieldKey: 'perf_ytd', label: 'Performance YTD %', category: 'Market', dataType: 'Percentage', description: 'Return from first trading day of current year' },
  { metricId: 'FLT-PERF1Y', fieldKey: 'perf_1y', label: 'Performance 1-Year %', category: 'Market', dataType: 'Percentage', description: 'Return over trailing 52 weeks' },

  // Technicals
  { metricId: 'FLT-RSI14', fieldKey: 'rsi_14', label: 'Relative Strength Index (14)', category: 'Technicals', dataType: 'Numeric', description: 'Momentum oscillator measuring speed and change of price moves' },
  { metricId: 'FLT-SMA50', fieldKey: 'sma_50', label: 'Simple Moving Average 50', category: 'Technicals', dataType: 'Numeric', description: '50-day arithmetic moving average' },
  { metricId: 'FLT-SMA200', fieldKey: 'sma_200', label: 'Simple Moving Average 200', category: 'Technicals', dataType: 'Numeric', description: '200-day long-term institutional trend benchmark' },
  { metricId: 'FLT-HIGH52W', fieldKey: 'high_52w', label: '52-Week High Proximity', category: 'Technicals', dataType: 'Percentage', description: 'Distance from the highest price in past 52 weeks' },
  { metricId: 'FLT-LOW52W', fieldKey: 'low_52w', label: '52-Week Low Proximity', category: 'Technicals', dataType: 'Percentage', description: 'Distance from the lowest price in past 52 weeks' },

  // Financials
  { metricId: 'FLT-REV', fieldKey: 'revenue_ttm', label: 'Total Revenue (TTM)', category: 'Financials', dataType: 'Numeric', description: 'Gross revenue earned over trailing 12 months' },
  { metricId: 'FLT-REVGROWTH', fieldKey: 'revenue_growth_yoy', label: 'Revenue Growth YoY %', category: 'Financials', dataType: 'Percentage', description: 'Top-line sales expansion compared to prior year' },
  { metricId: 'FLT-NETINC', fieldKey: 'net_income_ttm', label: 'Net Income (TTM)', category: 'Financials', dataType: 'Numeric', description: 'Bottom-line net earnings after taxes and interest' },
  { metricId: 'FLT-EPS', fieldKey: 'eps_dil_ttm', label: 'Diluted EPS (TTM)', category: 'Financials', dataType: 'Numeric', description: 'Earnings per share factoring all dilutive convertibles' },
  { metricId: 'FLT-EPSGROWTH', fieldKey: 'eps_growth_yoy', label: 'EPS Growth YoY %', category: 'Financials', dataType: 'Percentage', description: 'Annual percentage increase in diluted earnings per share' },
  { metricId: 'FLT-GROSSMARG', fieldKey: 'gross_margin_ttm', label: 'Gross Margin %', category: 'Financials', dataType: 'Percentage', description: 'Gross profit divided by revenue' },
  { metricId: 'FLT-OPMARG', fieldKey: 'operating_margin_ttm', label: 'Operating Margin %', category: 'Financials', dataType: 'Percentage', description: 'Operating income divided by revenue' },
  { metricId: 'FLT-NETMARG', fieldKey: 'net_margin_ttm', label: 'Net Margin %', category: 'Financials', dataType: 'Percentage', description: 'Net earnings divided by revenue' },
  { metricId: 'FLT-ROA', fieldKey: 'roa_ttm', label: 'Return on Assets % (ROA)', category: 'Financials', dataType: 'Percentage', description: 'Net income divided by total balance sheet assets' },
  { metricId: 'FLT-ROE', fieldKey: 'roe_ttm', label: 'Return on Equity % (ROE)', category: 'Financials', dataType: 'Percentage', description: 'Net income divided by total shareholders equity' },
  { metricId: 'FLT-FCF', fieldKey: 'free_cash_flow', label: 'Free Cash Flow (TTM)', category: 'Financials', dataType: 'Numeric', description: 'Operating cash flow minus capital expenditures' },

  // Dividends
  { metricId: 'FLT-DIVYIELD', fieldKey: 'div_yield_ttm', label: 'Dividend Yield % (TTM)', category: 'Dividends', dataType: 'Percentage', description: 'Annual dividend payout divided by current stock price' },
  { metricId: 'FLT-DIVRATE', fieldKey: 'dividend_rate', label: 'Annual Dividend Rate', category: 'Dividends', dataType: 'Numeric', description: 'Total dollar amount of dividends paid per share annually' },
  { metricId: 'FLT-PAYOUTRATIO', fieldKey: 'payout_ratio_ttm', label: 'Payout Ratio %', category: 'Dividends', dataType: 'Percentage', description: 'Percentage of net income paid out as dividends' },
  { metricId: 'FLT-DIVYEARS', fieldKey: 'dividend_growth_years', label: 'Consecutive Dividend Years', category: 'Dividends', dataType: 'Numeric', description: 'Unbroken consecutive years of dividend payout or increase' },

  // Descriptive
  { metricId: 'FLT-SECTOR', fieldKey: 'sector', label: 'Economic Sector', category: 'Descriptive', dataType: 'Categorical', description: 'Broad economic sector classification' },
  { metricId: 'FLT-INDUSTRY', fieldKey: 'industry', label: 'Industry Sub-group', category: 'Descriptive', dataType: 'Categorical', description: 'Granular industry business classification' },
  { metricId: 'FLT-EXCHANGE', fieldKey: 'exchange', label: 'Primary Exchange', category: 'Descriptive', dataType: 'Categorical', description: 'Primary listing stock exchange venue' },
];

interface AddFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMetric: (metric: FilterMetricOption, operator: string, value: any) => void;
  activeMetricIds: string[];
}

export function AddFilterModal({
  isOpen,
  onClose,
  onSelectMetric,
  activeMetricIds,
}: AddFilterModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeStep, setActiveStep] = useState<'SELECT_METRIC' | 'CONFIGURE_FILTER'>('SELECT_METRIC');
  const [targetMetric, setTargetMetric] = useState<FilterMetricOption | null>(null);

  // Configuration state
  const [operator, setOperator] = useState<string>('GTE');
  const [numericValue, setNumericValue] = useState<string>('0');
  const [rangeMin, setRangeMin] = useState<string>('0');
  const [rangeMax, setRangeMax] = useState<string>('100');
  const [categoricalValue, setCategoricalValue] = useState<string>('');

  const categories = ['All', 'Valuation', 'Market', 'Technicals', 'Financials', 'Dividends', 'Descriptive'];

  const filteredMetrics = useMemo(() => {
    return ALL_FILTER_METRICS.filter((m) => {
      const matchesCat = selectedCategory === 'All' || m.category === selectedCategory;
      const matchesQuery =
        m.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  const handleMetricClick = (metric: FilterMetricOption) => {
    setTargetMetric(metric);
    if (metric.dataType === 'Numeric' || metric.dataType === 'Percentage') {
      setOperator('GTE');
      setNumericValue('0');
    } else if (metric.dataType === 'Categorical') {
      setOperator('IN');
      setCategoricalValue('');
    }
    setActiveStep('CONFIGURE_FILTER');
  };

  const handleApplyFilter = () => {
    if (!targetMetric) return;
    let finalVal: any = parseFloat(numericValue) || 0;
    if (operator === 'BETWEEN') {
      finalVal = [parseFloat(rangeMin) || 0, parseFloat(rangeMax) || 0];
    } else if (targetMetric.dataType === 'Categorical') {
      finalVal = categoricalValue.split(',').map((s) => s.trim()).filter(Boolean);
    }

    onSelectMetric(targetMetric, operator, finalVal);
    handleClose();
  };

  const handleClose = () => {
    setActiveStep('SELECT_METRIC');
    setTargetMetric(null);
    setSearchQuery('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl bg-[#1e222d] border border-[#2a2e39] text-[#d1d4dc] p-0 overflow-hidden shadow-2xl rounded-lg">
        {/* Header */}
        <DialogHeader className="border-b border-[#2a2e39] px-5 py-4 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#2962ff]" />
            <DialogTitle className="text-sm font-bold text-white tracking-tight">
              {activeStep === 'SELECT_METRIC' ? 'Add Filter Metric' : `Configure Filter: ${targetMetric?.label}`}
            </DialogTitle>
          </div>
        </DialogHeader>

        {activeStep === 'SELECT_METRIC' ? (
          <div className="flex flex-col h-[480px]">
            {/* Search Input Bar */}
            <div className="p-3 border-b border-[#2a2e39] bg-[#131722]/60">
              <div className="relative flex items-center">
                <Search className="absolute left-3 w-4 h-4 text-[#787b86]" />
                <input
                  type="text"
                  placeholder="Search metrics, ratios, financial statements..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#1e222d] border border-[#2a2e39] rounded pl-9 pr-4 py-2 text-xs text-white placeholder-[#787b86] focus:outline-none focus:border-[#2962ff] transition-colors"
                  autoFocus
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`whitespace-nowrap px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#2962ff] text-white'
                        : 'bg-[#2a2e39]/60 text-[#787b86] hover:text-[#d1d4dc] hover:bg-[#2a2e39]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Metrics List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#2a2e39]/50 p-2">
              {filteredMetrics.map((m) => {
                const isAlreadyActive = activeMetricIds.includes(m.fieldKey) || activeMetricIds.includes(m.metricId);
                return (
                  <div
                    key={m.metricId}
                    onClick={() => handleMetricClick(m)}
                    className="flex items-center justify-between p-2.5 rounded hover:bg-[#2a2e39]/60 cursor-pointer transition-colors group"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white group-hover:text-[#2962ff] transition-colors">
                          {m.label}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#2a2e39] text-[#787b86] font-mono">
                          {m.category}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#2a2e39]/50 text-[#787b86] font-mono">
                          {m.dataType}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#787b86] leading-tight line-clamp-1">
                        {m.description}
                      </p>
                    </div>

                    {isAlreadyActive && (
                      <span className="flex items-center gap-1 text-[10px] text-[#089981] font-medium px-2 py-0.5 rounded bg-[#089981]/10">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>
                );
              })}

              {filteredMetrics.length === 0 && (
                <div className="p-8 text-center text-[#787b86] text-xs italic">
                  No filter metrics found matching &quot;{searchQuery}&quot;
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Step 2: Configure Filter */
          <div className="p-6 flex flex-col gap-4">
            <div className="p-3 bg-[#131722] rounded border border-[#2a2e39]">
              <span className="text-xs font-bold text-white block mb-0.5">{targetMetric?.label}</span>
              <p className="text-[11px] text-[#787b86]">{targetMetric?.description}</p>
            </div>

            {/* Operator Selection */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#787b86]">Evaluation Operator</label>
              <select
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
                className="bg-[#131722] border border-[#2a2e39] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2962ff]"
              >
                {targetMetric?.dataType !== 'Categorical' ? (
                  <>
                    <option value="GTE">Above or Equal (&gt;=)</option>
                    <option value="LTE">Below or Equal (&lt;=)</option>
                    <option value="GT">Strictly Greater Than (&gt;)</option>
                    <option value="LT">Strictly Less Than (&lt;)</option>
                    <option value="BETWEEN">Between (Range)</option>
                    <option value="EQ">Exactly Equal (==)</option>
                  </>
                ) : (
                  <>
                    <option value="IN">In List</option>
                    <option value="NOT_IN">Not In List</option>
                    <option value="EQ">Equals</option>
                    <option value="NEQ">Does Not Equal</option>
                  </>
                )}
              </select>
            </div>

            {/* Value Input */}
            {operator === 'BETWEEN' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#787b86]">Minimum</label>
                  <input
                    type="number"
                    value={rangeMin}
                    onChange={(e) => setRangeMin(e.target.value)}
                    className="bg-[#131722] border border-[#2a2e39] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2962ff]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#787b86]">Maximum</label>
                  <input
                    type="number"
                    value={rangeMax}
                    onChange={(e) => setRangeMax(e.target.value)}
                    className="bg-[#131722] border border-[#2a2e39] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2962ff]"
                  />
                </div>
              </div>
            ) : targetMetric?.dataType === 'Categorical' ? (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[#787b86]">Enter Values (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Technology, Healthcare, Financials"
                  value={categoricalValue}
                  onChange={(e) => setCategoricalValue(e.target.value)}
                  className="bg-[#131722] border border-[#2a2e39] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2962ff]"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[#787b86]">Threshold Value</label>
                <input
                  type="number"
                  value={numericValue}
                  onChange={(e) => setNumericValue(e.target.value)}
                  className="bg-[#131722] border border-[#2a2e39] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2962ff]"
                />
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#2a2e39] mt-2">
              <button
                onClick={() => setActiveStep('SELECT_METRIC')}
                className="px-3 py-1.5 rounded text-xs text-[#787b86] hover:text-white transition-colors"
              >
                &larr; Back to Metrics
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleClose}
                  className="px-4 py-1.5 rounded text-xs text-[#787b86] hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApplyFilter}
                  className="px-5 py-1.5 rounded text-xs font-semibold bg-[#2962ff] text-white hover:bg-[#1e53e5] transition-colors shadow-md"
                >
                  Apply Filter
                </button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
