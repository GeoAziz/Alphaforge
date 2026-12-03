'use client';

import { useMemo, useState } from 'react';
import { StickerAsset, StickerAssetCategory, STICKER_ASSETS } from '@/lib/charting/sticker-assets';

interface StickerPickerDialogProps {
  open: boolean;
  onClose: () => void;
  onPick: (asset: StickerAsset) => void;
}

const TABS: Array<{ id: StickerAssetCategory; label: string }> = [
  { id: 'emoji', label: 'Emojis' },
  { id: 'sticker', label: 'Stickers' },
  { id: 'icon', label: 'Icons' },
];

export function StickerPickerDialog({ open, onClose, onPick }: StickerPickerDialogProps) {
  const [activeTab, setActiveTab] = useState<StickerAssetCategory>('emoji');
  const [query, setQuery] = useState('');
  const visibleAssets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return STICKER_ASSETS.filter((asset) =>
      asset.category === activeTab &&
      (!normalizedQuery || asset.label.toLowerCase().includes(normalizedQuery))
    );
  }, [activeTab, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sticker-picker-title"
        className="w-full max-w-md overflow-hidden rounded-lg border border-[#2a2e39] bg-[#1e222d] text-[#d1d4dc] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3">
          <h2 id="sticker-picker-title" className="text-sm font-semibold text-white">Chart assets</h2>
          <button type="button" onClick={onClose} aria-label="Close asset picker" className="rounded px-2 py-1 text-xs hover:bg-[#2a2e39]">
            Close
          </button>
        </div>
        <div role="tablist" aria-label="Asset categories" className="flex border-b border-[#2a2e39] px-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3 py-2 text-xs ${activeTab === tab.id ? 'border-[#2962ff] text-white' : 'border-transparent text-[#787b86]'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <label className="block p-3 text-xs text-[#b2b5be]">
          Search assets
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="mt-1 w-full rounded border border-[#363a45] bg-[#131722] px-3 py-2 text-white"
          />
        </label>
        <div className="grid max-h-64 grid-cols-4 gap-2 overflow-auto px-3 pb-3">
          {visibleAssets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => {
                onPick(asset);
                onClose();
              }}
              title={asset.label}
              aria-label={`Place ${asset.label}`}
              className="flex flex-col items-center gap-1 rounded border border-[#2a2e39] p-3 hover:border-[#2962ff] hover:bg-[#2962ff]/10"
            >
              <span className="text-2xl" aria-hidden="true">{asset.glyph}</span>
              <span className="text-[10px]">{asset.label}</span>
            </button>
          ))}
          {visibleAssets.length === 0 && (
            <p className="col-span-4 py-6 text-center text-xs text-[#787b86]">No assets found.</p>
          )}
        </div>
      </section>
    </div>
  );
}
