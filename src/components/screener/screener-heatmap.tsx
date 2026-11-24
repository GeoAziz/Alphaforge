'use client';

import React, { useState, useMemo } from 'react';
import { ScreenerStockItem } from '@/lib/screener/mock-universe';
import { formatPrice, formatPercent, formatCompactCurrency } from '@/lib/screener/formatters';
import { ChevronDown, Layers, Maximize2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ScreenerHeatmapProps {
  data: ScreenerStockItem[];
  onSelectStock?: (symbol: string) => void;
}

export function ScreenerHeatmap({ data, onSelectStock }: ScreenerHeatmapProps) {
  const [sizeMetric, setSizeMetric] = useState<'market_cap' | 'volume'>('market_cap');
  const [colorMetric, setColorMetric] = useState<'change_percent' | 'perf_1m' | 'perf_ytd'>('change_percent');
  const [selectedStock, setSelectedStock] = useState<ScreenerStockItem | null>(null);

  // Group stocks by sector
  const sectorGroups = useMemo(() => {
    const groups: Record<string, ScreenerStockItem[]> = {};
    for (const item of data) {
      const sector = item.sector || 'Other';
      if (!groups[sector]) groups[sector] = [];
      groups[sector].push(item);
    }

    // Sort items within each sector by sizeMetric descending
    for (const sector in groups) {
      groups[sector].sort((a: any, b: any) => (b[sizeMetric] || 0) - (a[sizeMetric] || 0));
    }

    // Calculate total size per sector to sort sectors
    const sortedSectors = Object.entries(groups).sort(([, aList], [, bList]) => {
      const sumA = aList.reduce((acc: number, curr: any) => acc + (curr[sizeMetric] || 0), 0);
      const sumB = bList.reduce((acc: number, curr: any) => acc + (curr[sizeMetric] || 0), 0);
      return sumB - sumA;
    });

    return sortedSectors;
  }, [data, sizeMetric]);

  const getTileBg = (val: number | null | undefined) => {
    if (val === null || val === undefined) return '#2a2e39';
    if (val >= 3) return '#089981';
    if (val >= 1.5) return '#0dae93';
    if (val > 0) return '#106456';
    if (val === 0) return '#363a45';
    if (val <= -3) return '#f23645';
    if (val <= -1.5) return '#d82b39';
    return '#84222b';
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#131722] text-[#d1d4dc] overflow-hidden p-3 gap-2">
      {/* Heatmap Controls Bar (CTRL-16, CTRL-17, CTRL-18) */}
      <div className="flex items-center justify-between border-b border-[#2a2e39] pb-2 text-xs">
        <div className="flex items-center gap-3">
          {/* CTRL-17: Heatmap Sizing */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#787b86]">Size:</span>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1e222d] border border-[#2a2e39] text-white hover:border-[#434651]">
                <span>{sizeMetric === 'market_cap' ? 'Market Capitalization' : 'Trading Volume'}</span>
                <ChevronDown className="w-3 h-3 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs">
                <DropdownMenuItem onClick={() => setSizeMetric('market_cap')} className="hover:bg-[#2a2e39] cursor-pointer">
                  Market Capitalization
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSizeMetric('volume')} className="hover:bg-[#2a2e39] cursor-pointer">
                  Trading Volume
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* CTRL-18: Heatmap Color Metric */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#787b86]">Color:</span>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1e222d] border border-[#2a2e39] text-white hover:border-[#434651]">
                <span>
                  {colorMetric === 'change_percent'
                    ? 'Performance (1D %)'
                    : colorMetric === 'perf_1m'
                    ? 'Performance (1M %)'
                    : 'Performance (YTD %)'}
                </span>
                <ChevronDown className="w-3 h-3 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="border-[#2a2e39] bg-[#1e222d] text-white text-xs">
                <DropdownMenuItem onClick={() => setColorMetric('change_percent')} className="hover:bg-[#2a2e39] cursor-pointer">
                  Performance (1D %)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColorMetric('perf_1m')} className="hover:bg-[#2a2e39] cursor-pointer">
                  Performance (1M %)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColorMetric('perf_ytd')} className="hover:bg-[#2a2e39] cursor-pointer">
                  Performance (YTD %)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1 text-[10px] text-[#787b86]">
          <span className="w-3 h-3 rounded-sm bg-[#f23645]" /> &lt; -3%
          <span className="w-3 h-3 rounded-sm bg-[#84222b] ml-1" /> -1%
          <span className="w-3 h-3 rounded-sm bg-[#363a45] ml-1" /> 0%
          <span className="w-3 h-3 rounded-sm bg-[#106456] ml-1" /> +1%
          <span className="w-3 h-3 rounded-sm bg-[#089981] ml-1" /> &gt; +3%
        </div>
      </div>

      {/* Treemap Sector Grid */}
      <div className="flex-1 overflow-auto rounded border border-[#2a2e39] p-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 bg-[#131722]">
        {sectorGroups.map(([sectorName, items]) => (
          <div
            key={sectorName}
            className="flex flex-col rounded border border-[#2a2e39]/60 bg-[#1e222d]/40 p-2 overflow-hidden shadow"
          >
            {/* Sector Header */}
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#2a2e39]/50 text-xs">
              <span className="font-bold text-[#f0f3fa] truncate">{sectorName}</span>
              <span className="text-[10px] text-[#787b86] font-mono">{items.length} stocks</span>
            </div>

            {/* Sector Stock Tiles */}
            <div className="flex-1 grid grid-cols-3 gap-1 min-h-[140px]">
              {items.map((stock) => {
                const colorVal = stock[colorMetric];
                const { text: pctText } = formatPercent(colorVal);
                const bg = getTileBg(colorVal);

                return (
                  <div
                    key={stock.symbol}
                    onClick={() => {
                      setSelectedStock(stock);
                      if (onSelectStock) onSelectStock(stock.symbol);
                    }}
                    style={{ backgroundColor: bg }}
                    className="flex flex-col items-center justify-center p-1.5 rounded cursor-pointer transition-transform hover:scale-[1.03] hover:z-10 shadow-sm text-center select-none group"
                    title={`${stock.symbol} (${stock.name}): ${formatPrice(stock.price)} | ${pctText} | MktCap: ${formatCompactCurrency(stock.market_cap)}`}
                  >
                    <span className="text-xs font-bold text-white tracking-wide">
                      {stock.symbol}
                    </span>
                    <span className="text-[11px] font-mono text-white/90 font-semibold leading-tight">
                      {pctText}
                    </span>
                    <span className="text-[9px] text-white/70 font-mono mt-0.5">
                      {formatPrice(stock.price)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
