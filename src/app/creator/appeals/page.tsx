'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Scale } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import type { AppealDossier } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorAppealsPage() {
  const [appeals, setAppeals] = useState<AppealDossier[]>([]);

  useEffect(() => {
    creatorApi.listReviewsAndAppeals().then((res) => setAppeals(res.appeals));
  }, []);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-025"
        label="Appeals"
        status="amber"
        title="Appeals"
        subtitle="Formal appeal dossiers submitted to the Independent Review Board."
        actions={
          <Link
            href="/creator/appeals/new"
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" /> File Appeal
          </Link>
        }
      />

      {appeals.length === 0 ? (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-10 text-center space-y-3">
          <Scale className="mx-auto h-8 w-8 text-amber-400" />
          <div className="text-sm font-semibold text-slate-100">No active appeals</div>
          <p className="text-xs text-slate-400">
            If an IRB verification decision was rejected or requires clarification, you can file an appeal dossier.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appeals.map((a) => (
            <div key={a.id} className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-100">
                  {a.strategy_name} · <span className="font-mono text-cyan-400">{a.id}</span>
                </span>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-amber-400">
                  {a.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">{a.rationale}</p>
              <div className="text-[11px] text-slate-500">
                Review Ref: {a.review_id} · Filed {a.created_at}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
