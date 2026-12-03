'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import type { VerificationRequirement, VerificationSubmission } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorVerificationPage() {
  const [requirements, setRequirements] = useState<VerificationRequirement[]>([]);
  const [pipeline, setPipeline] = useState<VerificationSubmission[]>([]);

  useEffect(() => {
    creatorApi.getVerification().then((res) => {
      setRequirements(res.requirements);
      setPipeline(res.pipeline);
    });
  }, []);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-017"
        label="Verification Pipeline"
        title="Verification Pipeline"
        subtitle="All submissions and their current review states. Review is independent of operational and listing status."
        actions={
          <Link
            href="/creator/submissions/new"
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400"
          >
            <ShieldCheck className="h-4 w-4" /> New Submission
          </Link>
        }
      />

      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
        <h2 className="text-sm font-semibold text-slate-200 mb-3">Validation Requirements (CR-016)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {requirements.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-100">{r.title}</div>
                <div className="text-[11px] text-slate-400">{r.category}</div>
              </div>
              <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                {r.threshold}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
        <h2 className="text-sm font-semibold text-slate-200 mb-3">Verification Pipeline (CR-017)</h2>
        <div className="space-y-2">
          {pipeline.map((sub) => (
            <div key={sub.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-100">{sub.strategy_name}</span>
                <span className="text-slate-400 ml-2">{sub.id} · {sub.version}</span>
              </div>
              <span className="rounded-full border border-slate-700 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
                {sub.stage} ({sub.status})
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
