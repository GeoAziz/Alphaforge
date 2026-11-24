import React from 'react';
import { CalendarDomain } from '@/lib/calendar/domain-contracts';
import { Filter, RotateCcw, SlidersHorizontal, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface CalendarFilterToolbarProps {
  domain: CalendarDomain;
  minImportance: number; // -1, 0, 1
  onChangeImportance: (val: number) => void;
  selectedCategory: string;
  onChangeCategory: (cat: string) => void;
  onResetFilters: () => void;
  categories: string[];
}

export const CalendarFilterToolbar: React.FC<CalendarFilterToolbarProps> = ({
  domain,
  minImportance,
  onChangeImportance,
  selectedCategory,
  onChangeCategory,
  onResetFilters,
  categories,
}) => {
  // Cycle importance: -1 -> 0 -> 1 -> -1
  const handleCycleImportance = () => {
    if (minImportance === -1) onChangeImportance(0);
    else if (minImportance === 0) onChangeImportance(1);
    else onChangeImportance(-1);
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[#131722] border-b border-[#2a2e39] text-xs text-[#d1d4dc] select-none">
      <div className="flex items-center space-x-3">
        {/* Economic Specific Filters */}
        {domain === 'economic' && (
          <>
            {/* Importance 3-bar signal button */}
            <button
              onClick={handleCycleImportance}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded border transition-colors ${
                minImportance !== -1
                  ? 'bg-[#1e222d] border-[#2962ff] text-white'
                  : 'bg-[#1e222d] border-[#2a2e39] text-[#787b86] hover:text-white'
              }`}
              title={`Importance Threshold: ${
                minImportance === 1 ? 'High only' : minImportance === 0 ? 'Medium & High' : 'All events'
              }`}
            >
              <div className="flex items-end space-x-0.5 h-3.5">
                <div
                  className={`w-1 rounded-sm ${
                    minImportance >= -1 ? 'bg-[#2962ff] h-1.5' : 'bg-[#434651] h-1.5'
                  }`}
                />
                <div
                  className={`w-1 rounded-sm ${
                    minImportance >= 0 ? 'bg-[#2962ff] h-2.5' : 'bg-[#434651] h-2.5'
                  }`}
                />
                <div
                  className={`w-1 rounded-sm ${
                    minImportance >= 1 ? 'bg-[#2962ff] h-3.5' : 'bg-[#434651] h-3.5'
                  }`}
                />
              </div>
              <span className="text-[11px] font-medium">
                {minImportance === 1 ? 'High' : minImportance === 0 ? 'Med+' : 'Importance'}
              </span>
            </button>

            {/* Category Dropdown */}
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => onChangeCategory(e.target.value)}
                className="bg-[#1e222d] border border-[#2a2e39] rounded px-2.5 py-1 text-xs text-[#d1d4dc] hover:border-[#363a45] outline-none cursor-pointer"
              >
                <option value="ALL">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* Screener Cross-Product Handoff Actions */}
        {domain === 'earnings' && (
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 text-[#787b86]">
              <Filter className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#a3a6af]">
                US Earnings Consensus
              </span>
            </div>
            <Link
              href="/screener?preset=earnings_announcements"
              className="flex items-center space-x-1 px-2 py-0.5 rounded bg-[#1e222d] border border-[#2a2e39] text-[#2962ff] hover:text-white hover:border-[#2962ff] transition-colors text-[11px] font-medium"
              title="Open full screener for companies reporting this week"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Open in Screener</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </Link>
          </div>
        )}

        {domain === 'dividends' && (
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 text-[#787b86]">
              <Filter className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#a3a6af]">
                Corporate Distributions
              </span>
            </div>
            <Link
              href="/screener?preset=high_dividend_yield"
              className="flex items-center space-x-1 px-2 py-0.5 rounded bg-[#1e222d] border border-[#2a2e39] text-[#089981] hover:text-white hover:border-[#089981] transition-colors text-[11px] font-medium"
              title="Filter and rank high yield dividend stocks in screener"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Screen High-Yield Stocks</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </Link>
          </div>
        )}

        {domain === 'ipo' && (
          <div className="flex items-center space-x-2 text-[#787b86]">
            <Filter className="w-3.5 h-3.5" />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#a3a6af]">
              Primary Market Pipeline
            </span>
          </div>
        )}
      </div>

      {/* Right: Reset Button */}
      <button
        onClick={onResetFilters}
        className="flex items-center space-x-1 text-[#787b86] hover:text-white transition-colors"
        title="Reset all filters"
      >
        <RotateCcw className="w-3 h-3" />
        <span className="text-[11px]">Reset</span>
      </button>
    </div>
  );
};
