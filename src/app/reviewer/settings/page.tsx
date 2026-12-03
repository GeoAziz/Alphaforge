'use client';

import React, { useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';
import { useReviewer } from '@/components/reviewer/reviewer-context';

export default function ReviewerSettingsPage() {
  const [settings, setSettings] = useState<any | null>(null);
  const { refresh } = useReviewer();

  useEffect(() => {
    reviewerApi.getSettings().then(setSettings);
  }, []);

  const toggleNotif = async (key: string) => {
    if (!settings) return;
    const next = { ...settings.notifications, [key]: !settings.notifications[key] };
    const updated = await reviewerApi.patchSettings({ notifications: next });
    setSettings(updated);
    await refresh();
  };

  if (!settings) return <div className="text-xs text-slate-400">Loading settings…</div>;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-xl font-semibold">Reviewer Settings</h1>
      <div className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] space-y-3 text-xs">
        <div className="font-semibold text-sm">Notification Preferences</div>
        {Object.entries(settings.notifications || {}).map(([k, v]) => (
          <label key={k} className="flex items-center justify-between py-1.5 border-b border-slate-800 cursor-pointer">
            <span className="capitalize">{k} notifications</span>
            <input type="checkbox" checked={Boolean(v)} onChange={() => toggleNotif(k)} />
          </label>
        ))}
      </div>
    </div>
  );
}
