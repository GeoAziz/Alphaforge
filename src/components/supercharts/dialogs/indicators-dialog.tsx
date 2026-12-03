'use client';

import React, { useState } from 'react';
import { X, Search, Activity, Check } from 'lucide-react';
import { IndicatorInstance } from '@/lib/charting/types';

export interface IndicatorCatalogItem {
  type: IndicatorInstance['type'];
  name: string;
  category: 'Technicals' | 'Oscillators' | 'Volatility';
  description: string;
  defaultParams: Record<string, number>;
  paneIndex: number;
}

const INDICATOR_CATALOG: IndicatorCatalogItem[] = [
  {
    type: 'RSI',
    name: 'Relative Strength Index (RSI)',
    category: 'Oscillators',
    description: 'Momentum oscillator measuring speed and change of price movements (14, close).',
    defaultParams: { period: 14 },
    paneIndex: 1,
  },
  {
    type: 'SMA',
    name: 'Simple Moving Average (SMA)',
    category: 'Technicals',
    description: 'Arithmetic moving average of closing prices.',
    defaultParams: { period: 20 },
    paneIndex: 0,
  },
  {
    type: 'EMA',
    name: 'Exponential Moving Average (EMA)',
    category: 'Technicals',
    description: 'Weighted moving average giving more weight to recent bars.',
    defaultParams: { period: 21 },
    paneIndex: 0,
  },
  {
    type: 'MACD',
    name: 'Moving Average Convergence Divergence (MACD)',
    category: 'Oscillators',
    description: 'Trend-following momentum indicator (12, 26, 9).',
    defaultParams: { fast: 12, slow: 26, signal: 9 },
    paneIndex: 1,
  },
  {
    type: 'BB',
    name: 'Bollinger Bands (BB)',
    category: 'Volatility',
    description: 'Volatility bands placed above and below a moving average (20, 2).',
    defaultParams: { period: 20, stdDev: 2 },
    paneIndex: 0,
  },
  {
    type: 'VWAP',
    name: 'Volume Weighted Average Price (VWAP)',
    category: 'Technicals',
    description: 'Intraday benchmark weighted by trading volume.',
    defaultParams: {},
    paneIndex: 0,
  },
];

interface IndicatorsDialogProps {
  open: boolean;
  onClose: () => void;
  showRSI: boolean;
  activeIndicators: IndicatorInstance[];
  onToggleRSI: () => void;
  onToggleIndicator: (item: IndicatorCatalogItem) => void;
}

export function IndicatorsDialog({
  open,
  onClose,
  showRSI,
  activeIndicators,
  onToggleRSI,
  onToggleIndicator,
}: IndicatorsDialogProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'Technicals' | 'Oscillators' | 'Volatility'>('ALL');

  if (!open) return null;

  const filtered = INDICATOR_CATALOG.filter((item) => {
    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesQuery =
      !query.trim() ||
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.type.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const isActive = (item: IndicatorCatalogItem) => {
    if (item.type === 'RSI') return showRSI;
    return activeIndicators.some((ind) => ind.type === item.type && ind.visible);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl rounded-lg border border-[#2a2e39] bg-[#1e222d] text-[#d1d4dc] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2962ff]" />
            <h2 className="text-sm font-semibold text-white">Indicators, Metrics &amp; Strategies</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#787b86] hover:bg-[#2a2e39] hover:text-white"
            aria-label="Close indicators dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#2a2e39] px-4 py-2.5 flex items-center gap-2 bg-[#131722]">
          <Search className="h-4 w-4 text-[#787b86]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search indicators (RSI, SMA, EMA, MACD, Bollinger Bands, VWAP)..."
            className="w-full bg-transparent text-xs text-white placeholder-[#787b86] focus:outline-none"
            autoFocus
          />
        </div>

        <div className="flex h-80">
          <div className="w-40 border-r border-[#2a2e39] bg-[#131722]/60 p-2 space-y-1 text-xs">
            {(['ALL', 'Technicals', 'Oscillators', 'Volatility'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`w-full text-left px-2.5 py-1.5 rounded transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#2962ff]/20 text-[#2962ff] font-medium'
                    : 'text-[#b2b5be] hover:bg-[#2a2e39] hover:text-white'
                }`}
              >
                {cat === 'ALL' ? 'All Built-ins' : cat}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {filtered.map((item) => {
              const active = isActive(item);
              return (
                <button
                  key={item.type}
                  onClick={() => {
                    if (item.type === 'RSI') onToggleRSI();
                    else onToggleIndicator(item);
                  }}
                  className="w-full flex items-start justify-between rounded border border-transparent px-3 py-2 text-left hover:border-[#2a2e39] hover:bg-[#2a2e39]/60 transition-colors"
                >
                  <div>
                    <div className="text-xs font-medium text-white flex items-center gap-2">
                      {item.name}
                      <span className="rounded bg-[#2a2e39] px-1.5 py-0.5 text-[10px] text-[#787b86]">
                        {item.paneIndex === 0 ? 'Overlay' : 'Study Pane'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#787b86]">{item.description}</p>
                  </div>
                  {active && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#2962ff]/20 px-2 py-0.5 text-[10px] font-medium text-[#2962ff]">
                      <Check className="h-3 w-3" /> Active
                    </span>
                  )}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-12 text-center text-xs text-[#787b86]">No matching indicators found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
