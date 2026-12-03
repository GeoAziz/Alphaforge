'use client';

import React, { useState } from 'react';
import { X, Search } from 'lucide-react';
import { ChartInstrument } from '@/lib/charting/types';

interface SymbolSearchDialogProps {
  open: boolean;
  onClose: () => void;
  instruments: ChartInstrument[];
  onSelectInstrument: (inst: ChartInstrument) => void;
}

export function SymbolSearchDialog({
  open,
  onClose,
  instruments,
  onSelectInstrument,
}: SymbolSearchDialogProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'stock' | 'crypto' | 'index'>('all');

  if (!open) return null;

  const filtered = instruments.filter((inst) => {
    const matchesCat = category === 'all' || inst.type === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      inst.symbol.toLowerCase().includes(q) ||
      inst.ticker.toLowerCase().includes(q) ||
      inst.name.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
      <div className="w-full max-w-xl rounded-lg border border-[#2a2e39] bg-[#1e222d] text-[#d1d4dc] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3">
          <h2 className="text-sm font-semibold text-white">Symbol Search</h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#787b86] hover:bg-[#2a2e39] hover:text-white"
            aria-label="Close symbol search"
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
            placeholder="Search symbol or company (AAPL, BTCUSDT, NVDA, SPX)..."
            className="w-full bg-transparent text-xs text-white placeholder-[#787b86] focus:outline-none"
            autoFocus
          />
        </div>

        <div className="flex gap-1.5 border-b border-[#2a2e39] px-4 py-2 text-xs">
          {(['all', 'stock', 'crypto', 'index'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded px-2.5 py-1 capitalize transition-colors ${
                category === cat
                  ? 'bg-[#2962ff]/20 text-[#2962ff] font-medium'
                  : 'text-[#b2b5be] hover:bg-[#2a2e39] hover:text-white'
              }`}
            >
              {cat === 'all' ? 'All' : cat === 'index' ? 'Indices' : `${cat}s`}
            </button>
          ))}
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.map((inst) => (
            <button
              key={inst.symbol}
              onClick={() => {
                onSelectInstrument(inst);
                onClose();
              }}
              className="w-full flex items-center justify-between rounded px-3 py-2 text-left text-xs hover:bg-[#2a2e39] transition-colors"
            >
              <div>
                <span className="font-bold text-white">{inst.ticker}</span>
                <span className="ml-2 text-[#787b86]">{inst.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="uppercase text-[#787b86]">{inst.type}</span>
                <span className="rounded bg-[#131722] px-1.5 py-0.5 text-[#b2b5be]">
                  {inst.exchange}
                </span>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="py-8 text-center text-xs text-[#787b86]">No matching symbols found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
