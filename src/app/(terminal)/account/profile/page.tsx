'use client';

import { useEffect, useState } from 'react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { subscriberApi } from '@/lib/subscriber/api';

export default function AccountProfilePage() {
  const { isLiveBackend } = useSubscriberContext();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isLiveBackend) return;
    void subscriberApi.getProfile().then((p) => {
      setFullName(p.fullName);
      setEmail(p.email);
    }).catch(() => {});
  }, [isLiveBackend]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(false);
    await subscriberApi.updateProfile({ fullName, email });
    setSaved(true);
  };

  return (
    <div className="p-6 md:p-8 max-w-xl space-y-4 text-slate-200">
      <h1 className="text-2xl font-black uppercase text-slate-100">Profile</h1>
      {!isLiveBackend && <DemoDataNotice />}
      <form onSubmit={handleSubmit} className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
        <div>
          <label className="block font-bold uppercase text-slate-400 mb-1">Full Name</label>
          <input autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-[#1E293B] border border-slate-700 rounded px-3 py-2 text-slate-100" />
        </div>
        <div>
          <label className="block font-bold uppercase text-slate-400 mb-1">Email</label>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#1E293B] border border-slate-700 rounded px-3 py-2 text-slate-100" />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={!isLiveBackend} className="px-4 py-2 rounded bg-cyan-500 text-slate-950 font-black uppercase disabled:opacity-50">
            Save Profile
          </button>
          {saved && <span className="text-emerald-400">Saved</span>}
        </div>
      </form>
    </div>
  );
}
