'use client';

import React from 'react';
import { ScreenerPreset } from '@/lib/screener/screener-presets';

interface ScreenerPresetChipsProps {
  presets: ScreenerPreset[];
  activePresetId: string;
  onSelectPreset: (preset: ScreenerPreset) => void;
}

export function ScreenerPresetChips({
  presets,
  activePresetId,
  onSelectPreset,
}: ScreenerPresetChipsProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-4 py-1.5 border-b border-[#2a2e39] bg-[#131722] no-scrollbar">
      {presets.map((preset) => {
        const isActive = preset.id === activePresetId || preset.presetId === activePresetId;
        return (
          <button
            key={preset.id || preset.presetId}
            onClick={() => onSelectPreset(preset)}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all ${
              isActive
                ? 'bg-[#2962ff] text-white shadow-sm'
                : 'bg-[#1e222d] text-[#787b86] hover:bg-[#2a2e39] hover:text-[#d1d4dc] border border-transparent'
            }`}
            title={preset.description}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}
