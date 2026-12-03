'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckSquare, ArrowRight } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import type { VerificationRequirement } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorValidationPage() {
  const [requirements, setRequirements] = useState<VerificationRequirement[]>([]);

  useEffect(() => {
    creatorApi.getVerification().then((res) => setRequirements(res.requirements));
  }, []);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-016"
        label="Validation Requirements"
        title="Validation Requirements"
        subtitle="These thresholds are the current discovery baseline and must be confirmed against approved policy before production enforcement."
        actions={
          <Link
            href="/creator/verification"
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-slate-400/25 bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-[#253347]"
          >
            Verification Pipeline <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {requirements.map((r) => (
          <div
            key={r.id}
            className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{r.title}</div>
                <div className="text-xs text-slate-400 mt-0.5">{r.category}</div>
              </div>
            </div>
            <span className="shrink-0 rounded-lg border border-cyan-500/30 bg-cyan-500/12 px-2.5 py-1 text-xs font-semibold text-cyan-400">
              {r.threshold}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
