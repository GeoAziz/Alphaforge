'use client';

import React, { useEffect, useState } from 'react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorPreferencesPage() {
  const {
    profile,
    screenCodes,
    setScreenCodes,
    theme,
    setTheme,
    refresh,
    showToast,
  } = useCreatorContext();
  const [timezone, setTimezone] = useState('UTC');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.timezone) setTimezone(profile.timezone);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await creatorApi.updateProfile({ timezone, theme });
      await refresh();
      showToast('Preferences saved', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <ScreenHeader
        code="CR-032"
        label="Preferences"
        title="Preferences"
        subtitle="Display, notification and accessibility settings."
      />

      <form onSubmit={handleSave} className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-5">
        {/* Screen Code Badges Toggle */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-400/10">
          <div>
            <div className="text-sm font-semibold text-slate-100">Show Screen Codes (CR-xxx)</div>
            <div className="text-xs text-slate-400">
              Display specification screen tags above page headings.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={screenCodes}
            onClick={() => {
              const next = !screenCodes;
              setScreenCodes(next);
              showToast(`Screen codes ${next ? 'enabled' : 'hidden'}`, 'info');
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              screenCodes ? 'bg-cyan-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                screenCodes ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Theme Selection */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-400/10">
          <div>
            <div className="text-sm font-semibold text-slate-100">Studio Theme</div>
            <div className="text-xs text-slate-400">Choose your Creator Studio color scheme.</div>
          </div>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value === 'light' ? 'light' : 'dark')}
            className="rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="dark">Dark (Default)</option>
            <option value="light">Light</option>
          </select>
        </div>

        {/* Timezone */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-100">Reporting Timezone</div>
            <div className="text-xs text-slate-400">Used for backtest timestamps and paper-trading logs.</div>
          </div>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">America/New_York (ET)</option>
            <option value="Europe/London">Europe/London (GMT)</option>
            <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
          </select>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
