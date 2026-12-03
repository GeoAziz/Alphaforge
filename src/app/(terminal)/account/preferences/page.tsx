'use client';

import { useEffect, useState } from 'react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { subscriberApi } from '@/lib/subscriber/api';

export default function AccountPreferencesPage() {
  const { isLiveBackend } = useSubscriberContext();
  const [displayCurrency, setDisplayCurrency] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isLiveBackend) return;
    void subscriberApi.getPreferences().then((p) => {
      setDisplayCurrency(p.displayCurrency);
      setTimezone(p.timezone);
      setReducedMotion(p.reducedMotion);
      setEmailAlerts(p.emailAlerts);
    }).catch(() => {});
  }, [isLiveBackend]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(false);
    await subscriberApi.updatePreferences({ displayCurrency, timezone, reducedMotion, emailAlerts });
    setSaved(true);
  };

  return (
    <div className="p-6 md:p-8 max-w-xl space-y-4 text-slate-200">
      <h1 className="text-2xl font-black uppercase text-slate-100">Preferences</h1>
      {!isLiveBackend && <DemoDataNotice />}
      <form onSubmit={handleSubmit} className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
        <div>
          <label className="block font-bold uppercase text-slate-400 mb-1">Display Currency</label>
          <select value={displayCurrency} onChange={(e) => setDisplayCurrency(e.target.value)} className="w-full bg-[#1E293B] border border-slate-700 rounded px-3 py-2 text-slate-100">
            <option value="USD">USD</option>
            <option value="KES">KES</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div>
          <label className="block font-bold uppercase text-slate-400 mb-1">Timezone</label>
          <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full bg-[#1E293B] border border-slate-700 rounded px-3 py-2 text-slate-100">
            <option value="UTC">UTC</option>
            <option value="Africa/Nairobi">Africa/Nairobi</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Europe/London">Europe/London</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-slate-300">
          <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
          <span>Prefer Reduced Motion</span>
        </label>
        <label className="flex items-center gap-2 text-slate-300">
          <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
          <span>Email notifications</span>
        </label>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={!isLiveBackend} className="px-4 py-2 rounded bg-cyan-500 text-slate-950 font-black uppercase disabled:opacity-50">
            Save Preferences
          </button>
          {saved && <span className="text-emerald-400">Saved</span>}
        </div>
      </form>
    </div>
  );
}
