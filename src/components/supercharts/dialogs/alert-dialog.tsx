'use client';

import React, { useState, useEffect } from 'react';
import { X, Bell } from 'lucide-react';

export interface ChartAlertItem {
  id: string;
  symbol: string;
  condition: 'Crossing Up' | 'Crossing Down';
  price: number;
  note: string;
  active: boolean;
  createdAt: number;
}

interface AlertDialogProps {
  open: boolean;
  onClose: () => void;
  symbol: string;
  defaultPrice: number;
  onCreateAlert: (alert: ChartAlertItem) => void;
}

export function AlertDialog({
  open,
  onClose,
  symbol,
  defaultPrice,
  onCreateAlert,
}: AlertDialogProps) {
  const [condition, setCondition] = useState<'Crossing Up' | 'Crossing Down'>('Crossing Up');
  const [price, setPrice] = useState(defaultPrice.toFixed(2));
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setPrice(defaultPrice.toFixed(2));
      setNote('');
    }
  }, [open, defaultPrice]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) return;

    onCreateAlert({
      id: `alert_${Date.now()}`,
      symbol,
      condition,
      price: numericPrice,
      note: note.trim() || `${symbol} ${condition} ${numericPrice.toFixed(2)}`,
      active: true,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-lg border border-[#2a2e39] bg-[#1e222d] text-[#d1d4dc] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#2962ff]" />
            <h2 className="text-sm font-semibold text-white">Create Alert on {symbol}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#787b86] hover:bg-[#2a2e39] hover:text-white"
            aria-label="Close alert dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="text-[#787b86]">Condition</span>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'Crossing Up' | 'Crossing Down')}
              className="w-full rounded border border-[#2a2e39] bg-[#131722] px-2.5 py-1.5 text-white"
            >
              <option value="Crossing Up">Crossing Up</option>
              <option value="Crossing Down">Crossing Down</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[#787b86]">Trigger Price</span>
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded border border-[#2a2e39] bg-[#131722] px-2.5 py-1.5 text-white focus:border-[#2962ff] focus:outline-none"
              required
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[#787b86]">Message (optional)</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`${symbol} price target reached`}
              className="w-full rounded border border-[#2a2e39] bg-[#131722] px-2.5 py-1.5 text-white focus:border-[#2962ff] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#2a2e39] px-4 py-2.5 bg-[#131722]">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#2a2e39] px-3 py-1.5 text-xs text-[#b2b5be] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded bg-[#2962ff] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1e53e5]"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  );
}
