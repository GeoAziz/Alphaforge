'use client';

import React, { useState } from 'react';
import { ColumnDef } from '@/lib/screener/column-definitions';
import { ScreenerStockItem } from '@/lib/screener/mock-universe';
import {
  formatPrice,
  formatPercent,
  formatCompactNumber,
  formatCompactCurrency,
  formatGenericNumber,
} from '@/lib/screener/formatters';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Star,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  ExternalLink,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ScreenerTableProps {
  columns: ColumnDef[];
  data: ScreenerStockItem[];
  sortMetric: string;
  sortDirection: 'asc' | 'desc';
  onSort: (metricId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenColumnConfig?: () => void;
  onToggleWatchlist?: (symbol: string) => void;
}

export function ScreenerTable({
  columns,
  data,
  sortMetric,
  sortDirection,
  onSort,
  onOpenColumnConfig,
  onToggleWatchlist,
}: ScreenerTableProps) {
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set(['AAPL', 'NVDA']));

  const toggleStar = (e: React.MouseEvent, symbol: string) => {
    e.stopPropagation();
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(symbol)) next.delete(symbol);
      else next.add(symbol);
      return next;
    });
    if (onToggleWatchlist) onToggleWatchlist(symbol);
  };

  // Render cell content based on canonical column formatting
  const renderCellContent = (item: any, col: ColumnDef) => {
    const rawVal = item[col.fieldKey] ?? item[col.id];

    switch (col.format) {
      case 'currency':
        return <span className="font-mono text-[#d1d4dc]">{formatPrice(rawVal)}</span>;

      case 'compact_currency':
        return <span className="font-mono text-[#d1d4dc]">{formatCompactCurrency(rawVal)}</span>;

      case 'percent': {
        const { text, isPositive, isNegative } = formatPercent(rawVal);
        const colorClass = isPositive
          ? 'text-[#089981]'
          : isNegative
          ? 'text-[#f23645]'
          : 'text-[#787b86]';
        return <span className={`font-mono font-medium ${colorClass}`}>{text}</span>;
      }

      case 'compact_number':
        return <span className="font-mono text-[#d1d4dc]">{formatCompactNumber(rawVal)}</span>;

      case 'number':
        return <span className="font-mono text-[#d1d4dc]">{formatGenericNumber(rawVal)}</span>;

      case 'badge': {
        if (!rawVal) return <span className="text-[#787b86]">—</span>;
        const str = String(rawVal).toUpperCase();
        let badgeColor = 'bg-[#2a2e39] text-[#d1d4dc]';
        if (str.includes('STRONG BUY')) badgeColor = 'bg-[#089981]/20 text-[#089981] border border-[#089981]/40';
        else if (str.includes('BUY')) badgeColor = 'bg-[#089981]/10 text-[#089981]';
        else if (str.includes('SELL')) badgeColor = 'bg-[#f23645]/20 text-[#f23645] border border-[#f23645]/40';
        else if (str.includes('NEUTRAL')) badgeColor = 'bg-[#787b86]/20 text-[#787b86]';
        return (
          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${badgeColor}`}>
            {rawVal}
          </span>
        );
      }

      case 'text':
      default:
        return <span className="text-[#d1d4dc] truncate max-w-[180px]">{rawVal ?? '—'}</span>;
    }
  };

  // Filter out symbol column if present in dynamic list (handled via sticky left cell)
  const displayCols = columns.filter((c) => c.canonicalId !== 'COL-SYM' && c.fieldKey !== 'symbol');

  return (
    <div className="relative flex-1 w-full overflow-auto rounded border border-[#2a2e39] bg-[#131722] shadow-xl">
      <table className="w-full border-collapse text-left text-xs text-[#d1d4dc]">
        {/* Sticky Table Header */}
        <thead className="sticky top-0 z-20 bg-[#1e222d] text-[#787b86] text-[11px] font-semibold tracking-wider uppercase border-b border-[#2a2e39] select-none">
          <tr>
            {/* Sticky Symbol Header */}
            <th
              scope="col"
              className="sticky left-0 z-30 w-[240px] min-w-[240px] bg-[#1e222d] px-3 py-2.5 border-r border-[#2a2e39] shadow-[2px_0_5px_rgba(0,0,0,0.4)] cursor-pointer hover:text-white transition-colors"
              onClick={() => onSort('symbol')}
            >
              <div className="flex items-center justify-between">
                <span>Symbol</span>
                {sortMetric === 'symbol' && (
                  sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-[#2962ff]" /> : <ArrowDown className="w-3.5 h-3.5 text-[#2962ff]" />
                )}
              </div>
            </th>

            {/* Dynamic Metric Column Headers */}
            {displayCols.map((col) => {
              const isSorted = sortMetric === col.fieldKey || sortMetric === col.id || sortMetric === col.canonicalId;
              return (
                <th
                  key={col.canonicalId || col.id}
                  scope="col"
                  style={{ width: col.width, minWidth: col.width }}
                  className={`px-3 py-2.5 cursor-pointer hover:bg-[#2a2e39]/60 hover:text-white transition-colors ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                  onClick={() => onSort(col.fieldKey || col.id)}
                  title={col.tooltip}
                >
                  <div className={`flex items-center gap-1.5 ${col.align === 'right' ? 'justify-end' : col.align === 'center' ? 'justify-center' : 'justify-start'}`}>
                    <span>{col.header}</span>
                    {isSorted ? (
                      sortDirection === 'asc' ? (
                        <ArrowUp className="w-3 h-3 text-[#2962ff] shrink-0" />
                      ) : (
                        <ArrowDown className="w-3 h-3 text-[#2962ff] shrink-0" />
                      )
                    ) : (
                      <ArrowUpDown className="w-2.5 h-2.5 text-[#434651] opacity-0 group-hover:opacity-100 shrink-0" />
                    )}
                  </div>
                </th>
              );
            })}

            {/* CTRL-13: Column Configuration Button on Header Far-Right */}
            <th className="sticky right-0 z-20 w-10 bg-[#1e222d] px-2 py-2 text-center border-l border-[#2a2e39]">
              <button
                onClick={onOpenColumnConfig}
                className="flex items-center justify-center p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
                title="Configure table columns"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-[#2a2e39]/60">
          {data.map((item: any) => {
            const isStarred = watchlist.has(item.symbol);
            const handleOpenChart = (e?: React.MouseEvent) => {
              if (e) e.stopPropagation();
              if (item.symbol) {
                window.open(`/chart?symbol=${encodeURIComponent(item.symbol)}`, '_blank');
              }
            };

            return (
              <tr
                key={item.id || item.symbol}
                onClick={handleOpenChart}
                className="hover:bg-[#1e222d]/80 transition-colors group cursor-pointer"
                title={`Click row to view full chart for ${item.symbol}`}
              >
                {/* Sticky Symbol Cell (Left Sticky with Row-Hover Context Actions) */}
                <td className="sticky left-0 z-10 bg-[#131722] group-hover:bg-[#1e222d] px-3 py-2 border-r border-[#2a2e39] shadow-[2px_0_5px_rgba(0,0,0,0.3)] transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Watchlist Star Icon */}
                      <button
                        onClick={(e) => toggleStar(e, item.symbol)}
                        className={`p-0.5 rounded transition-colors ${
                          isStarred
                            ? 'text-[#f5a623]'
                            : 'text-[#434651] opacity-0 group-hover:opacity-100 hover:text-white'
                        }`}
                        title={isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}
                      >
                        <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-[#f5a623]' : ''}`} />
                      </button>

                      <div className="w-5 h-5 rounded-full bg-[#2a2e39] flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                        {item.symbol ? item.symbol.slice(0, 2) : '—'}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={handleOpenChart}
                            className="font-bold text-[#f0f3fa] group-hover:text-[#2962ff] hover:underline transition-colors text-left"
                            title={`Open full chart for ${item.symbol}`}
                          >
                            {item.symbol}
                          </button>
                          {item.exchange && (
                            <span className="text-[10px] font-mono px-1 rounded bg-[#2a2e39] text-[#787b86]">
                              {item.exchange}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#787b86] truncate max-w-[130px]">
                          {item.name || item.symbol}
                        </span>
                      </div>
                    </div>

                    {/* Contextual 3-Dots Action Button */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity pl-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          onClick={(e) => e.stopPropagation()}
                          className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="start"
                          className="border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1 shadow-xl"
                        >
                          <DropdownMenuItem
                            onClick={handleOpenChart}
                            className="hover:bg-[#2a2e39] cursor-pointer flex items-center gap-2 text-[#d1d4dc] hover:text-white"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#2962ff]" />
                            <span>Open Full Chart</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => toggleStar(e, item.symbol)}
                            className="hover:bg-[#2a2e39] cursor-pointer flex items-center gap-2 text-[#d1d4dc] hover:text-white"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#089981]" />
                            <span>{isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </td>

                {/* Dynamic Metric Columns */}
                {displayCols.map((col) => (
                  <td
                    key={col.canonicalId || col.id}
                    className={`px-3 py-2 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {renderCellContent(item, col)}
                  </td>
                ))}

                {/* Rightmost Spacer Column */}
                <td className="w-10"></td>
              </tr>
            );
          })}

          {data.length === 0 && (
            <tr>
              <td
                colSpan={displayCols.length + 2}
                className="py-16 text-center text-[#787b86] text-sm italic"
              >
                No securities match the selected criteria.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
