'use client';

import React, { useState } from 'react';
import { X, Settings2 } from 'lucide-react';

export interface ChartSettingsState {
  showGrid: boolean;
  showVolume: boolean;
  showLegend: boolean;
  showWatermark: boolean;
  timezone: string;
  theme?: 'dark' | 'light';
}

interface ChartSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  scaleMode: 'normal' | 'log' | 'percentage';
  onChangeScaleMode: (mode: 'normal' | 'log' | 'percentage') => void;
  settings: ChartSettingsState;
  onUpdateSettings: (next: ChartSettingsState) => void;
}

type SettingsTab = 'Symbol' | 'Status line' | 'Scales' | 'Canvas' | 'Trading';

export function ChartSettingsDialog({
  open,
  onClose,
  scaleMode,
  onChangeScaleMode,
  settings,
  onUpdateSettings,
}: ChartSettingsDialogProps) {
  const [tab, setTab] = useState<SettingsTab>('Symbol');

  if (!open) return null;

  const tabs: SettingsTab[] = ['Symbol', 'Status line', 'Scales', 'Canvas', 'Trading'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
      <div className="w-full max-w-xl rounded-lg border border-[#2a2e39] bg-[#1e222d] text-[#d1d4dc] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a2e39] px-4 py-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-[#2962ff]" />
            <h2 className="text-sm font-semibold text-white">Chart Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#787b86] hover:bg-[#2a2e39] hover:text-white"
            aria-label="Close chart settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex h-72">
          <div className="w-36 border-r border-[#2a2e39] bg-[#131722]/60 p-2 space-y-1 text-xs">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`w-full text-left px-2.5 py-1.5 rounded transition-colors ${
                  tab === t
                    ? 'bg-[#2962ff]/20 text-[#2962ff] font-medium'
                    : 'text-[#b2b5be] hover:bg-[#2a2e39] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 space-y-4 text-xs overflow-y-auto">
            {tab === 'Symbol' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#787b86]">
                  Data Modification
                </div>
                <label className="flex items-center justify-between">
                  <span>Timezone</span>
                  <select
                    value={settings.timezone}
                    onChange={(e) => onUpdateSettings({ ...settings, timezone: e.target.value })}
                    className="rounded border border-[#2a2e39] bg-[#131722] px-2 py-1 text-white"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="Asia/Tokyo">Asia/Tokyo</option>
                  </select>
                </label>
                <label className="flex items-center justify-between">
                  <span>Show Volume Overlay</span>
                  <input
                    type="checkbox"
                    checked={settings.showVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, showVolume: e.target.checked })}
                    className="accent-[#2962ff]"
                  />
                </label>
              </div>
            )}

            {tab === 'Status line' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#787b86]">
                  OHLC &amp; Legend
                </div>
                <label className="flex items-center justify-between">
                  <span>Show In-Chart OHLC Legend</span>
                  <input
                    type="checkbox"
                    checked={settings.showLegend}
                    onChange={(e) => onUpdateSettings({ ...settings, showLegend: e.target.checked })}
                    className="accent-[#2962ff]"
                  />
                </label>
              </div>
            )}

            {tab === 'Scales' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#787b86]">
                  Price Scale Mode
                </div>
                <div className="flex gap-2">
                  {(['normal', 'log', 'percentage'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => onChangeScaleMode(m)}
                      className={`rounded px-3 py-1.5 capitalize border ${
                        scaleMode === m
                          ? 'border-[#2962ff] bg-[#2962ff]/20 text-white'
                          : 'border-[#2a2e39] bg-[#131722] text-[#b2b5be]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'Canvas' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#787b86]">
                  Background &amp; Grid
                </div>
                <label className="flex items-center justify-between">
                  <span>Color Theme</span>
                  <select
                    value={settings.theme || 'dark'}
                    onChange={(e) => onUpdateSettings({ ...settings, theme: e.target.value as 'dark' | 'light' })}
                    className="rounded border border-[#2a2e39] bg-[#131722] px-2 py-1 text-white"
                  >
                    <option value="dark">Dark (TradingView Dark)</option>
                    <option value="light">Light (TradingView Baseline)</option>
                  </select>
                </label>
                <label className="flex items-center justify-between">
                  <span>Show Grid Lines</span>
                  <input
                    type="checkbox"
                    checked={settings.showGrid}
                    onChange={(e) => onUpdateSettings({ ...settings, showGrid: e.target.checked })}
                    className="accent-[#2962ff]"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Show Symbol Watermark</span>
                  <input
                    type="checkbox"
                    checked={settings.showWatermark}
                    onChange={(e) => onUpdateSettings({ ...settings, showWatermark: e.target.checked })}
                    className="accent-[#2962ff]"
                  />
                </label>
              </div>
            )}

            {tab === 'Trading' && (
              <div className="text-[#787b86]">
                Quick-execution order buttons are displayed in the top-left symbol header.
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#2a2e39] px-4 py-2.5 bg-[#131722]">
          <button
            onClick={onClose}
            className="rounded bg-[#2962ff] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1e53e5]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
