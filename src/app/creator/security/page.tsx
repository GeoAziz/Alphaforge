'use client';

import React, { useState } from 'react';
import { Lock, ShieldCheck, Laptop } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorSecurityPage() {
  const { profile, refresh, showToast } = useCreatorContext();
  const [updatingMfa, setUpdatingMfa] = useState(false);

  const mfaEnabled = Boolean(profile?.mfa_enabled);

  const toggleMfa = async () => {
    setUpdatingMfa(true);
    try {
      await creatorApi.updateProfile({ mfa_enabled: !mfaEnabled });
      await refresh();
      showToast(
        !mfaEnabled ? 'Multi-factor authentication enabled' : 'Multi-factor authentication disabled',
        !mfaEnabled ? 'success' : 'warn'
      );
    } finally {
      setUpdatingMfa(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <ScreenHeader
        code="CR-031"
        label="Security"
        title="Security"
        subtitle="Password, multi-factor authentication and active sessions."
      />

      <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Multi-Factor Authentication (2FA)
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Required for IRB verification submissions and marketplace listing updates.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={updatingMfa}
            onClick={toggleMfa}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              mfaEnabled
                ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                : 'bg-cyan-500 text-[#04141a] hover:bg-cyan-400'
            }`}
          >
            {updatingMfa ? 'Updating...' : mfaEnabled ? 'MFA Enabled' : 'Enable MFA'}
          </button>
        </div>
      </section>

      <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Lock className="h-4 w-4 text-cyan-400" />
          <span>Active Sessions</span>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <Laptop className="h-4 w-4 text-slate-400" />
            <div>
              <div className="font-semibold text-slate-100">Current Browser Session</div>
              <div className="text-slate-400">Authenticated Creator Studio session</div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
            Active
          </span>
        </div>
      </section>
    </div>
  );
}
