'use client';

import React from 'react';
import { VIEW_MODE_TABS } from '@/lib/screener/column-definitions';
import { LayoutGrid, Table } from 'lucide-react';

interface ScreenerViewTabsProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  viewMode?: 'table' | 'heatmap';
  onToggleViewMode?: (mode: 'table' | 'heatmap') => void;
}

export function ScreenerViewTabs({
  activeTab,
  onSelectTab,
  viewMode = 'table',
  onToggleViewMode,
}: ScreenerViewTabsProps) {
  return (
    <div className="flex items-center justify-between border-b border-[#2a2e39] bg-[#131722] px-4">
      {/* CTRL-12: View Tabs Carousel (12 Standard Views) */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {VIEW_MODE_TABS.map((tab) => {
          const isActive = activeTab === tab.id || activeTab === tab.viewId;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`whitespace-nowrap px-3 py-2 text-xs font-semibold transition-colors border-b-2 ${
                isActive
                  ? 'border-[#2962ff] text-[#2962ff]'
                  : 'border-transparent text-[#787b86] hover:text-[#d1d4dc]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* CTRL-11: Table / Heatmap Toggle */}
      <div className="flex items-center gap-1 pl-2">
        <button
          onClick={() => onToggleViewMode && onToggleViewMode('table')}
          className={`flex h-7 w-7 items-center justify-center rounded ${
            viewMode === 'table' ? 'bg-[#2a2e39] text-[#2962ff]' : 'text-[#787b86] hover:text-white'
          }`}
          title="Table view"
        >
          <Table className="h-4 w-4" />
        </button>
        <button
          onClick={() => onToggleViewMode && onToggleViewMode('heatmap')}
          className={`flex h-7 w-7 items-center justify-center rounded ${
            viewMode === 'heatmap' ? 'bg-[#2a2e39] text-[#2962ff]' : 'text-[#787b86] hover:text-white'
          }`}
          title="Heatmap view"
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
