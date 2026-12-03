'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

export default function ReviewerProfilePage() {
  const [profile, setProfile] = useState<any | null>(null);
  const [type, setType] = useState('Creator exclusion');
  const [desc, setDesc] = useState('');

  const load = useCallback(async () => {
    setProfile(await reviewerApi.getProfile());
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (desc.trim().length < 5) return;
    await reviewerApi.addDeclaration(type, desc.trim());
    setDesc('');
    load();
  };

  if (!profile) return <div className="text-xs text-slate-400">Loading profile…</div>;

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-semibold">Reviewer Profile</h1>
      <div className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] text-xs space-y-1">
        <div className="text-base font-semibold">{profile.name}</div>
        <div className="text-slate-400">{profile.id} · {profile.role} · MFA: {profile.mfa}</div>
      </div>
      <div className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] text-xs space-y-3">
        <div className="font-semibold text-sm">Conflict of Interest Declarations</div>
        {(profile.declarations || []).map((d: any, i: number) => (
          <div key={i} className="flex items-center justify-between py-1.5 border-b border-slate-800">
            <span><b>{d.type}:</b> {d.desc}</span>
            {!d.locked && (
              <button onClick={async () => { await reviewerApi.removeDeclaration(i); load(); }} className="text-red-400 hover:underline">
                Remove
              </button>
            )}
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-2">
          <select value={type} onChange={(e) => setType(e.target.value)} className="px-2.5 py-1.5 rounded bg-[#0B0F17] border border-slate-800">
            <option>Creator exclusion</option>
            <option>Strategy exclusion</option>
            <option>Financial relationship</option>
          </select>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Add declaration…" className="flex-1 px-2.5 py-1.5 rounded bg-[#0B0F17] border border-slate-800" />
          <button onClick={handleAdd} className="px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-medium">Add</button>
        </div>
      </div>
    </div>
  );
}
