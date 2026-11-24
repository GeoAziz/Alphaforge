'use client';

import React, { useState, useMemo } from 'react';
import { Search, X, Check, Columns, RotateCcw, GripVertical } from 'lucide-react';
import {
  CANONICAL_COLUMN_MAP,
  VIEW_MODE_COLUMNS,
  ColumnDef,
} from '@/lib/screener/column-definitions';

interface ColumnConfigDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeColumns: ColumnDef[];
  activeTab: string;
  onUpdateColumns: (cols: ColumnDef[]) => void;
}

export function ColumnConfigDrawer({
  isOpen,
  onClose,
  activeColumns,
  activeTab,
  onUpdateColumns,
}: ColumnConfigDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // All 71 columns array
  const allColumnsList = useMemo(() => Object.values(CANONICAL_COLUMN_MAP), []);

  const categories = ['All', 'Descriptive', 'Market', 'Valuation', 'Performance', 'Technicals', 'Financials', 'Dividends', 'Funds', 'Bonds', 'Crypto'];

  const filteredColumns = useMemo(() => {
    return allColumnsList.filter((col) => {
      const matchesCat = selectedCategory === 'All' || col.category === selectedCategory;
      const matchesQuery =
        col.header.toLowerCase().includes(searchQuery.toLowerCase()) ||
        col.tooltip.toLowerCase().includes(searchQuery.toLowerCase()) ||
        col.canonicalId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [allColumnsList, searchQuery, selectedCategory]);

  const activeColumnIds = useMemo(
    () => new Set(activeColumns.map((c) => c.canonicalId || c.id)),
    [activeColumns]
  );

  const handleToggleColumn = (col: ColumnDef) => {
    const isCurrentlyActive = activeColumnIds.has(col.canonicalId || col.id);
    if (isCurrentlyActive) {
      if (activeColumns.length <= 2) return; // Prevent removing everything
      onUpdateColumns(activeColumns.filter((c) => (c.canonicalId || c.id) !== (col.canonicalId || col.id)));
    } else {
      onUpdateColumns([...activeColumns, col]);
    }
  };

  const handleResetToDefault = () => {
    const defaultCols = VIEW_MODE_COLUMNS[activeTab] || VIEW_MODE_COLUMNS.overview;
    onUpdateColumns(defaultCols);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-96 flex-col border-l border-[#2a2e39] bg-[#1e222d] shadow-2xl text-[#d1d4dc] animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3 bg-[#131722]/80">
        <div className="flex items-center gap-2">
          <Columns className="h-4 w-4 text-[#2962ff]" />
          <span className="text-sm font-bold text-white">Configure Columns</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleResetToDefault}
            className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#787b86] hover:bg-[#2a2e39] hover:text-white transition-colors"
            title="Reset to view defaults"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#787b86] hover:bg-[#2a2e39] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="p-3 border-b border-[#2a2e39] bg-[#131722]/40 flex flex-col gap-2">
        <div className="relative flex items-center">
          <Search className="absolute left-2.5 h-3.5 w-3.5 text-[#787b86]" />
          <input
            type="text"
            placeholder="Search 71 canonical columns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded border border-[#2a2e39] bg-[#1e222d] py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#787b86] focus:border-[#2962ff] focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#2962ff] text-white'
                  : 'bg-[#2a2e39] text-[#787b86] hover:text-[#d1d4dc]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Columns Counter */}
      <div className="px-4 py-2 border-b border-[#2a2e39]/60 text-[11px] text-[#787b86] flex justify-between">
        <span>Active in grid: <strong className="text-white">{activeColumns.length}</strong></span>
        <span>Available: {allColumnsList.length}</span>
      </div>

      {/* Column List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#2a2e39]/40 p-2">
        {filteredColumns.map((col) => {
          const isChecked = activeColumnIds.has(col.canonicalId || col.id);
          const isSticky = col.isSticky;
          return (
            <div
              key={col.canonicalId}
              onClick={() => !isSticky && handleToggleColumn(col)}
              className={`flex items-center justify-between p-2 rounded transition-colors cursor-pointer group ${
                isChecked ? 'bg-[#2962ff]/10 hover:bg-[#2962ff]/15' : 'hover:bg-[#2a2e39]/50'
              } ${isSticky ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={isSticky}
                  onChange={() => {}} // Controlled by row click
                  className="rounded border-[#2a2e39] bg-[#131722] text-[#2962ff] focus:ring-0 focus:ring-offset-0 cursor-pointer h-3.5 w-3.5"
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-medium text-white truncate group-hover:text-[#2962ff] transition-colors">
                    {col.header}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#787b86]">
                    <span>{col.category}</span>
                    <span>•</span>
                    <span className="font-mono">{col.canonicalId}</span>
                    {isSticky && (
                      <span className="text-[9px] px-1 rounded bg-[#2a2e39] text-[#2962ff] font-bold">
                        Sticky
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span className="text-[10px] text-[#787b86] font-mono shrink-0">
                {col.width}px
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="border-t border-[#2a2e39] p-3 bg-[#131722]/80 flex justify-end">
        <button
          onClick={onClose}
          className="rounded bg-[#2962ff] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e53e5] transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
