import React from 'react';
import { HoldingPosition } from '@/lib/portfolio/portfolio-contracts';
import { ExternalLink, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface PortfolioHoldingsViewProps {
  holdings: HoldingPosition[];
  onOpenAddTransaction: () => void;
}

export const PortfolioHoldingsView: React.FC<PortfolioHoldingsViewProps> = ({
  holdings,
  onOpenAddTransaction,
}) => {
  if (holdings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#787b86]">
        <p className="text-sm font-medium">No active holdings in this portfolio.</p>
        <button
          onClick={onOpenAddTransaction}
          className="mt-3 px-3 py-1.5 rounded bg-[#2962ff] text-white text-xs font-semibold hover:bg-[#1e53e5] transition-colors"
        >
          Add Your First Position
        </button>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-4 w-32">Symbol</th>
            <th className="py-2.5 px-4">Asset / Name</th>
            <th className="py-2.5 px-3 w-24 text-right">Shares</th>
            <th className="py-2.5 px-3 w-28 text-right">Avg Buy Price</th>
            <th className="py-2.5 px-3 w-28 text-right">Current Price</th>
            <th className="py-2.5 px-4 w-32 text-right">Market Value</th>
            <th className="py-2.5 px-4 w-32 text-right">Unrealized P&L</th>
            <th className="py-2.5 px-3 w-24 text-right">Allocation</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e222d] font-mono text-[11px]">
          {holdings.map((h) => {
            const isProfit = h.unrealizedPnL >= 0;

            return (
              <tr
                key={h.id}
                className="hover:bg-[#1e222d]/60 transition-colors group cursor-pointer"
              >
                {/* Symbol & Chart Link */}
                <td className="py-2.5 px-4">
                  <Link
                    href={`/chart?symbol=${h.exchange}:${h.symbol}&v=1`}
                    className="font-bold text-white group-hover:text-[#2962ff] transition-colors flex items-center space-x-1"
                    title={`Open Supercharts for ${h.symbol}`}
                  >
                    <span>{h.symbol}</span>
                    <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-70 transition-opacity" />
                  </Link>
                  <span className="text-[10px] text-[#787b86]">{h.exchange}</span>
                </td>

                {/* Company Name & Class */}
                <td className="py-2.5 px-4 font-sans">
                  <div className="text-[#d1d4dc] font-medium">{h.companyName}</div>
                  <span className="px-1.5 py-0.2 rounded bg-[#1e222d] border border-[#2a2e39] text-[9px] text-[#787b86]">
                    {h.assetClass}
                  </span>
                </td>

                {/* Shares */}
                <td className="py-2.5 px-3 text-right text-white">
                  {h.shares < 1 ? h.shares.toFixed(4) : h.shares.toLocaleString()}
                </td>

                {/* Avg Buy Price */}
                <td className="py-2.5 px-3 text-right text-[#787b86]">
                  ${h.avgBuyPrice.toFixed(2)}
                </td>

                {/* Current Price */}
                <td className="py-2.5 px-3 text-right text-white font-semibold">
                  ${h.currentPrice.toFixed(2)}
                </td>

                {/* Market Value */}
                <td className="py-2.5 px-4 text-right text-white font-bold">
                  ${h.marketValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>

                {/* Unrealized P&L */}
                <td className="py-2.5 px-4 text-right">
                  <div className={`font-semibold ${isProfit ? 'text-[#089981]' : 'text-[#f23645]'}`}>
                    {isProfit ? '+' : ''}${h.unrealizedPnL.toFixed(2)}
                  </div>
                  <div className={`text-[10px] ${isProfit ? 'text-[#089981]' : 'text-[#f23645]'}`}>
                    {isProfit ? '+' : ''}{h.unrealizedPnLPct.toFixed(2)}%
                  </div>
                </td>

                {/* Allocation % with bar */}
                <td className="py-2.5 px-3 text-right font-sans">
                  <span className="text-white font-mono">{h.allocationPct.toFixed(1)}%</span>
                  <div className="w-full bg-[#1e222d] h-1 rounded mt-1 overflow-hidden">
                    <div
                      className="bg-[#2962ff] h-full rounded"
                      style={{ width: `${Math.min(h.allocationPct, 100)}%` }}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
