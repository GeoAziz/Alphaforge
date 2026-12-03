'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function NewVerificationSubmissionPage() {
  const router = useRouter();
  const { strategies, showToast, refresh } = useCreatorContext();
  const [strategyId, setStrategyId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!strategyId && strategies.length > 0) {
      setStrategyId(strategies[0].id);
    }
  }, [strategies, strategyId]);

  const selected = strategies.find((s) => s.id === strategyId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await creatorApi.submitVerification({
        strategy_id: selected.id,
        version: selected.current_version,
        notes,
      });
      await refresh();
      showToast(`Submitted ${selected.name} (${selected.current_version}) for IRB verification`, 'success');
      router.push('/creator/verification');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <ScreenHeader
        code="CR-019"
        label="Verification Submission"
        title="Submit for Verification"
        subtitle="Package your strategy version, backtest evidence, and paper-trading track record for Independent Review Board evaluation."
      />

      <form onSubmit={handleSubmit} className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Strategy
          </label>
          <select
            value={strategyId}
            onChange={(e) => setStrategyId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100"
          >
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.current_version})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Reviewer Notes &amp; Risk Disclosures
          </label>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Summarize out-of-sample methodology, slippage assumptions, and capacity limits..."
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-slate-400/25 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !selected}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400 disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit to IRB'}
          </button>
        </div>
      </form>
    </div>
  );
}
