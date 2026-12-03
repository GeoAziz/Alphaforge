'use client';

import React from 'react';
import { Lock, Unlock, Trash2, Eye, EyeOff } from 'lucide-react';
import { ChartDrawingEntity } from '@/lib/charting/types';

interface FloatingDrawingToolbarProps {
  drawing: ChartDrawingEntity | null;
  onChangeColor: (id: string, color: string) => void;
  onToggleLock: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDelete: (id: string) => void;
}

const COLORS = ['#2962ff', '#ef5350', '#26a69a', '#ff9800', '#ab47bc', '#ffffff'];

export function FloatingDrawingToolbar({
  drawing,
  onChangeColor,
  onToggleLock,
  onToggleVisible,
  onDelete,
}: FloatingDrawingToolbarProps) {
  if (!drawing) return null;

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d]/95 px-2.5 py-1.5 text-xs text-[#d1d4dc] shadow-xl backdrop-blur">
      <span className="pr-1.5 text-[11px] font-medium text-[#787b86] capitalize border-r border-[#2a2e39]">
        {drawing.type.replace(/_/g, ' ')}
      </span>
      <div className="flex items-center gap-1 px-1">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => onChangeColor(drawing.id, c)}
            className={`h-3.5 w-3.5 rounded-full border ${
              drawing.properties.color === c ? 'border-white scale-110' : 'border-transparent'
            }`}
            style={{ backgroundColor: c }}
            title={`Color ${c}`}
          />
        ))}
      </div>
      <div className="h-4 w-px bg-[#2a2e39]" />
      <button
        onClick={() => onToggleLock(drawing.id)}
        className="rounded p-1 hover:bg-[#2a2e39] hover:text-white"
        title={drawing.locked ? 'Unlock drawing' : 'Lock drawing'}
      >
        {drawing.locked ? <Lock className="h-3.5 w-3.5 text-[#ff9800]" /> : <Unlock className="h-3.5 w-3.5" />}
      </button>
      <button
        onClick={() => onToggleVisible(drawing.id)}
        className="rounded p-1 hover:bg-[#2a2e39] hover:text-white"
        title={drawing.visible ? 'Hide drawing' : 'Show drawing'}
      >
        {drawing.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-[#787b86]" />}
      </button>
      <button
        onClick={() => onDelete(drawing.id)}
        className="rounded p-1 hover:bg-[#ef5350]/20 hover:text-[#ef5350]"
        title="Delete drawing"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
