'use client';

import React, { useEffect } from 'react';
import { Bell, Copy, RotateCcw, Settings, Activity, Layers } from 'lucide-react';

interface CanvasContextMenuProps {
  x: number;
  y: number;
  price: number;
  symbol: string;
  onClose: () => void;
  onCopyPrice: () => void;
  onAddAlertAtPrice: () => void;
  onResetChart: () => void;
  onToggleRSI: () => void;
  onOpenObjectTree: () => void;
  onOpenSettings: () => void;
}

export function CanvasContextMenu({
  x,
  y,
  price,
  symbol,
  onClose,
  onCopyPrice,
  onAddAlertAtPrice,
  onResetChart,
  onToggleRSI,
  onOpenObjectTree,
  onOpenSettings,
}: CanvasContextMenuProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const priceStr = price.toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50"
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        style={{ left: Math.min(x, window.innerWidth - 230), top: Math.min(y, window.innerHeight - 250) }}
        onClick={(e) => e.stopPropagation()}
        className="fixed w-56 rounded-md border border-[#2a2e39] bg-[#1e222d] py-1.5 text-xs text-[#d1d4dc] shadow-2xl"
      >
        <button
          onClick={() => {
            onCopyPrice();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <Copy className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Copy price {priceStr}</span>
        </button>
        <button
          onClick={() => {
            onAddAlertAtPrice();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <Bell className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Add alert on {symbol} @ {priceStr}</span>
        </button>
        <div className="my-1 border-t border-[#2a2e39]" />
        <button
          onClick={() => {
            onResetChart();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Reset chart view</span>
        </button>
        <button
          onClick={() => {
            onToggleRSI();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <Activity className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Toggle RSI study pane</span>
        </button>
        <button
          onClick={() => {
            onOpenObjectTree();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <Layers className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Object tree...</span>
        </button>
        <div className="my-1 border-t border-[#2a2e39]" />
        <button
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a2e39] hover:text-white"
        >
          <Settings className="h-3.5 w-3.5 text-[#787b86]" />
          <span>Settings...</span>
        </button>
      </div>
    </div>
  );
}
