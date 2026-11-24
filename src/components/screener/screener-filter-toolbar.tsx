'use client';

import React, { useState } from 'react';
import { Sparkles, ChevronDown, Plus, X, Globe, Filter } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

interface ActiveFilterItem {
  id: string;
  metricId: string;
  label: string;
  operator: string;
  value: any;
  displayText: string;
}

interface ScreenerFilterToolbarProps {
  assetClass: string;
  onQuickFilter: (metric: string, op: any, val: any) => void;
  activeFilters: ActiveFilterItem[];
  onRemoveFilter: (id: string) => void;
  onClearFilters: () => void;
  onOpenAddFilterModal?: () => void;
  onOpenAiFilterModal?: () => void;
  selectedMarket?: string;
  onSelectMarket?: (market: string) => void;
}

const COMMON_MARKETS = [
  { code: 'US', label: 'United States' },
  { code: 'CA', label: 'Canada' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'DE', label: 'Germany' },
  { code: 'JP', label: 'Japan' },
  { code: 'GLOBAL', label: 'Global / Multi-market' },
];

export function ScreenerFilterToolbar({
  assetClass,
  onQuickFilter,
  activeFilters,
  onRemoveFilter,
  onClearFilters,
  onOpenAddFilterModal,
  onOpenAiFilterModal,
  selectedMarket = 'US',
  onSelectMarket,
}: ScreenerFilterToolbarProps) {
  const [currentMarket, setCurrentMarket] = useState(selectedMarket);

  const handleMarketChange = (code: string) => {
    setCurrentMarket(code);
    if (onSelectMarket) onSelectMarket(code);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#2a2e39] bg-[#131722] px-4 py-2">
      {/* CTRL-06: + AI Prompt Trigger */}
      <button
        onClick={onOpenAiFilterModal}
        className="flex items-center gap-1.5 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs font-semibold text-[#2962ff] hover:border-[#2962ff]/60 hover:bg-[#2962ff]/10 transition-colors"
        title="Build filters with natural language"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>AI Filter</span>
      </button>

      {/* CTRL-07: Market / Geography Selector */}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs font-medium text-[#d1d4dc] hover:border-[#434651] hover:text-white transition-colors">
          <Globe className="h-3 w-3 text-[#787b86]" />
          <span>Market: <strong className="text-white">{currentMarket}</strong></span>
          <ChevronDown className="h-3 w-3 text-[#787b86]" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48 border-[#2a2e39] bg-[#1e222d] text-white p-1">
          <DropdownMenuLabel className="text-[10px] text-[#787b86] uppercase px-2 py-1">
            Exchange Geography
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-[#2a2e39]" />
          {COMMON_MARKETS.map((m) => (
            <DropdownMenuItem
              key={m.code}
              onClick={() => handleMarketChange(m.code)}
              className={`text-xs px-2 py-1.5 cursor-pointer rounded ${
                currentMarket === m.code ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
              }`}
            >
              {m.label} ({m.code})
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Quick Filter Presets */}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs text-[#787b86] hover:text-[#d1d4dc] hover:border-[#434651] transition-colors">
          <span>Market Cap</span>
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1">
          <DropdownMenuItem onClick={() => onQuickFilter('market_cap', 'GTE', 200_000_000_000)} className="hover:bg-[#2a2e39] cursor-pointer">
            Mega Cap (&gt; $200B)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('market_cap', 'BETWEEN', [10_000_000_000, 200_000_000_000])} className="hover:bg-[#2a2e39] cursor-pointer">
            Large Cap ($10B - $200B)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('market_cap', 'BETWEEN', [2_000_000_000, 10_000_000_000])} className="hover:bg-[#2a2e39] cursor-pointer">
            Mid Cap ($2B - $10B)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('market_cap', 'BETWEEN', [300_000_000, 2_000_000_000])} className="hover:bg-[#2a2e39] cursor-pointer">
            Small Cap ($300M - $2B)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs text-[#787b86] hover:text-[#d1d4dc] hover:border-[#434651] transition-colors">
          <span>P/E Ratio</span>
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1">
          <DropdownMenuItem onClick={() => onQuickFilter('pe_ttm', 'LT', 15)} className="hover:bg-[#2a2e39] cursor-pointer">
            Under 15 (Value)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('pe_ttm', 'BETWEEN', [15, 25])} className="hover:bg-[#2a2e39] cursor-pointer">
            15 - 25 (Fair Value)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('pe_ttm', 'GT', 25)} className="hover:bg-[#2a2e39] cursor-pointer">
            Over 25 (Growth)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Quick Filter: RSI (14) */}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs text-[#787b86] hover:text-[#d1d4dc] hover:border-[#434651] transition-colors">
          <span>RSI (14)</span>
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1">
          <DropdownMenuItem onClick={() => onQuickFilter('rsi_14', 'LT', 30)} className="hover:bg-[#2a2e39] cursor-pointer">
            Oversold (&lt; 30)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('rsi_14', 'BETWEEN', [30, 70])} className="hover:bg-[#2a2e39] cursor-pointer">
            Neutral (30 - 70)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('rsi_14', 'GT', 70)} className="hover:bg-[#2a2e39] cursor-pointer">
            Overbought (&gt; 70)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Quick Filter: Relative Volume */}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3 py-1 text-xs text-[#787b86] hover:text-[#d1d4dc] hover:border-[#434651] transition-colors">
          <span>Rel Volume</span>
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1">
          <DropdownMenuItem onClick={() => onQuickFilter('rel_volume', 'GTE', 1.5)} className="hover:bg-[#2a2e39] cursor-pointer">
            High Volume (&gt; 1.5x)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('rel_volume', 'GTE', 2.0)} className="hover:bg-[#2a2e39] cursor-pointer">
            Unusual Volume (&gt; 2.0x)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onQuickFilter('rel_volume', 'GTE', 3.0)} className="hover:bg-[#2a2e39] cursor-pointer">
            Volume Surge (&gt; 3.0x)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* CTRL-10: + Add Filter */}
      <button
        onClick={onOpenAddFilterModal}
        className="flex items-center gap-1 rounded-full border border-dashed border-[#2962ff]/60 px-3 py-1 text-xs font-semibold text-[#2962ff] hover:bg-[#2962ff]/10 hover:border-[#2962ff] transition-colors"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add Filter</span>
      </button>

      {/* CTRL-08: Active Filter Chips & CTRL-09: Filter Chip Remove (x) */}
      {activeFilters.map((f) => (
        <div
          key={f.id}
          className="flex items-center gap-1.5 rounded-full border border-[#2962ff]/40 bg-[#2962ff]/10 px-2.5 py-1 text-xs font-medium text-[#f0f3fa]"
        >
          <span className="text-[#787b86]">{f.label}:</span>
          <span className="text-[#2962ff] font-semibold">{f.displayText}</span>
          <button
            onClick={() => onRemoveFilter(f.id)}
            className="ml-1 rounded-full p-0.5 text-[#787b86] hover:bg-[#2a2e39] hover:text-white transition-colors"
            title="Remove filter"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}

      {activeFilters.length > 0 && (
        <button
          onClick={onClearFilters}
          className="text-xs text-[#787b86] hover:text-white underline ml-1 transition-colors"
        >
          Clear all
        </button>
      )}
    </div>
  );
}
