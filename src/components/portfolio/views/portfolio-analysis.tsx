import React from 'react';
import { MOCK_HOLDINGS } from '@/lib/portfolio/mock-portfolio-data';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export const PortfolioAnalysisView: React.FC = () => {
  const assetData = [
    { name: 'Stocks (US Equities)', value: 7847.55, color: '#2962ff' },
    { name: 'Crypto Spot', value: 2268.48, color: '#f7931a' },
    { name: 'Cash Reserves', value: 10000.00, color: '#089981' },
  ];

  const sectorData = [
    { name: 'Technology (Semiconductors)', pct: 50.47, color: '#2962ff' },
    { name: 'Consumer Electronics', pct: 27.10, color: '#9c27b0' },
    { name: 'Decentralized Finance', pct: 22.43, color: '#f7931a' },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Asset Class Allocation Pie Chart */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Asset Class Breakdown</h3>
          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assetData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {assetData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#131722', borderColor: '#2a2e39', borderRadius: '4px', fontSize: '11px' }}
                  formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Value']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-xs font-mono">
            {assetData.map((a) => (
              <div key={a.name} className="flex justify-between items-center py-1 border-b border-[#2a2e39]">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.color }} />
                  <span className="text-[#d1d4dc] font-sans text-xs">{a.name}</span>
                </div>
                <span className="text-white font-semibold">${a.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sector Allocation Treemap & Screener Rebalancing */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-4 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Sector Diversification</h3>
              <span className="px-2 py-0.5 rounded text-[10px] bg-amber-400/20 text-amber-400 border border-amber-400/30">
                Tech Overweight (77.5%)
              </span>
            </div>

            <p className="text-xs text-[#787b86]">
              Portfolio is heavily concentrated in Electronic Technology. Consider rebalancing into Financials or Healthcare.
            </p>

            <div className="space-y-2 pt-2">
              {sectorData.map((s) => (
                <div key={s.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-sans">
                    <span className="text-[#d1d4dc]">{s.name}</span>
                    <span className="text-white font-mono font-semibold">{s.pct.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-[#131722] h-2 rounded overflow-hidden">
                    <div className="h-full rounded" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rebalance Handoff Link to Screener */}
          <div className="p-3 bg-[#131722] rounded border border-[#2a2e39] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="w-4 h-4 text-[#2962ff]" />
              <div className="text-xs">
                <div className="text-white font-medium">Rebalance Portfolio</div>
                <div className="text-[#787b86] text-[11px]">Screen underweight value & dividend sectors</div>
              </div>
            </div>
            <Link
              href="/screener?preset=high_dividend_yield"
              className="px-3 py-1.5 rounded bg-[#2962ff]/20 hover:bg-[#2962ff]/30 text-[#2962ff] text-xs font-semibold flex items-center space-x-1 border border-[#2962ff]/30 transition-colors"
            >
              <span>Launch Screener</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
