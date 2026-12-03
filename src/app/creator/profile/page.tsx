'use client';

import React, { useEffect, useState } from 'react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorProfilePage() {
  const { profile, refresh, showToast } = useCreatorContext();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name ?? '');
      setHandle(profile.handle ?? '');
      setBio(profile.bio ?? '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await creatorApi.updateProfile({
        name: name || profile?.name,
        handle: handle || profile?.handle,
        bio: bio || profile?.bio,
      });
      await refresh();
      showToast('Creator profile updated', 'success');
    } finally {
      setSaving(false);
    }
  };

  const initials = profile?.short_name?.slice(0, 2).toUpperCase() ?? 'CR';

  return (
    <div className="max-w-2xl space-y-6">
      <ScreenHeader
        code="CR-030"
        label="Creator Profile"
        title="Creator Profile"
        subtitle="Manage your public marketplace profile and private account information."
      />

      <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-slate-400/25 bg-gradient-to-br from-slate-700 to-slate-800 text-lg font-bold text-slate-100">
          {initials}
        </div>
        <div>
          <div className="text-base font-semibold text-slate-50">{profile?.name ?? 'Creator'}</div>
          <div className="text-xs text-cyan-400 font-medium">✓ {profile?.tier ?? 'Verified Creator'}</div>
          <div className="text-xs text-slate-400 mt-0.5">{profile?.email ?? 'creator@alphaforge.io'}</div>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Display Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Creator Handle
          </label>
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Bio
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
