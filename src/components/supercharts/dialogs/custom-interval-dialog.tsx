'use client';

import { FormEvent, useState } from 'react';
import { CustomIntervalInput, createCustomInterval } from '@/lib/charting/interval-config';

interface CustomIntervalDialogProps {
  open: boolean;
  onClose: () => void;
  onApply: (interval: string) => void;
}

const UNIT_OPTIONS: Array<{ value: CustomIntervalInput['unit']; label: string }> = [
  { value: 'm', label: 'Minutes' },
  { value: 'h', label: 'Hours' },
  { value: 'D', label: 'Days' },
  { value: 'W', label: 'Weeks' },
];

export function CustomIntervalDialog({ open, onClose, onApply }: CustomIntervalDialogProps) {
  const [value, setValue] = useState(1);
  const [unit, setUnit] = useState<CustomIntervalInput['unit']>('m');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const interval = createCustomInterval({ value, unit });
      setError(null);
      onApply(interval.id);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Invalid interval');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" role="presentation">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-interval-title"
        className="w-full max-w-sm rounded-lg border border-[#2a2e39] bg-[#1e222d] p-5 shadow-2xl"
      >
        <h2 id="custom-interval-title" className="mb-4 text-sm font-semibold text-white">
          Custom interval
        </h2>
        <div className="flex gap-3">
          <label className="flex-1 text-xs text-[#b2b5be]">
            Value
            <input
              aria-label="Interval value"
              type="number"
              min={1}
              step={1}
              value={value}
              onChange={(event) => setValue(Number(event.target.value))}
              className="mt-1 w-full rounded border border-[#363a45] bg-[#131722] px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="flex-1 text-xs text-[#b2b5be]">
            Unit
            <select
              aria-label="Interval unit"
              value={unit}
              onChange={(event) => setUnit(event.target.value as CustomIntervalInput['unit'])}
              className="mt-1 w-full rounded border border-[#363a45] bg-[#131722] px-3 py-2 text-sm text-white"
            >
              {UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded px-3 py-2 text-xs text-[#b2b5be] hover:bg-[#2a2e39]">
            Cancel
          </button>
          <button type="submit" className="rounded bg-[#2962ff] px-3 py-2 text-xs font-medium text-white hover:bg-[#1e53e5]">
            Apply
          </button>
        </div>
      </form>
    </div>
  );
}
