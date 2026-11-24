import React, { useState } from 'react';
import { MOCK_EQUITY_CURVE, MOCK_HOLDINGS } from '@/lib/portfolio/mock-portfolio-data';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Award, ShieldAlert, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export const PortfolioOverviewView: React.FC = () => {
  const [range, setRange] = useState<'1M' | '3M' | 'YTD' | '1Y' | 'ALL'>('YTD');

  const ranges: ('1M' | '3M' | 'YTD' | '1Y' | 'ALL')[] = ['1M', '3M', 'YTD', '1Y', 'ALL'];

  return (
    <div className="p-4 space-y-4">
      {/* Top Section: Equity Curve vs S&P 500 Benchmark */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Performance vs Benchmark</h3>
            <p className="text-xs text-[#787b86]">Cumulative equity return vs S&P 500 Index (SPY)</p>
          </div>

          {/* Timeframe Buttons */}
          <div className="flex items-center space-x-1 bg-[#131722] p-0.5 rounded border border-[#2a2e39]">
            {ranges.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  range === r
                    ? 'bg-[#2962ff] text-white'
                    : 'text-[#787b86] hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Recharts Area Chart */}
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={MOCK_EQUITY_CURVE} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#089981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#089981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#434651" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#434651"
                fontSize={11}
                tickLine={false}
                domain={['auto', 'auto']}
                tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#131722', borderColor: '#2a2e39', borderRadius: '4px', fontSize: '11px' }}
                labelStyle={{ color: '#d1d4dc' }}
                formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Portfolio Value']}
              />
              <Area type="monotone" dataKey="value" stroke="#089981" strokeWidth={2} fillOpacity={1} fill="url(#equityGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Section: Risk Metrics & Top Contributors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Risk Metrics */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-4 space-y-3">
          <div className="flex items-center space-x-2 text-white font-semibold text-xs">
            <ShieldAlert className="w-4 h-4 text-[#2962ff]" />
            <span>Risk Statistics</span>
          </div>
          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-[#2a2e39]">
              <span className="text-[#787b86]">Sharpe Ratio</span>
              <span className="text-white font-semibold">2.41</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2a2e39]">
              <span className="text-[#787b86]">Beta (vs SPY)</span>
              <span className="text-white font-semibold">1.18</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2a2e39]">
              <span className="text-[#787b86]">Max Drawdown</span>
              <span className="text-[#f23645] font-semibold">-12.4%</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#787b86]">Win Rate</span>
              <span className="text-[#089981] font-semibold">78.5%</span>
            </div>
          </div>
        </div>

        {/* Top Asset Contributors */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-4 md:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-white font-semibold text-xs">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Top Portfolio Contributors</span>
            </div>
            <Link href="/screener?preset=high_momentum_stocks" className="text-xs text-[#2962ff] hover:underline flex items-center space-x-1">
              <span>Find more leaders</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {MOCK_HOLDINGS.map((h) => (
              <div key={h.id} className="p-3 bg-[#131722] rounded border border-[#2a2e39] space-y-1">
                <div className="flex justify-between text-xs font-bold text-white">
                  <span>{h.symbol}</span>
                  <span className="text-[#089981]">+{h.unrealizedPnLPct.toFixed(1)}%</span>
                </div>
                <div className="text-[11px] text-[#787b86] truncate">{h.companyName}</div>
                <div className="text-xs font-mono text-white font-semibold">
                  ${h.marketValue.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
