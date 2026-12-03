'use client';

import React, { useEffect, useState } from 'react';
import { creatorApi } from '@/lib/creator/api';
import type { AppealDossier, ReviewFeedback } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorReviewsPage() {
  const [reviews, setReviews] = useState<ReviewFeedback[]>([]);
  const [appeals, setAppeals] = useState<AppealDossier[]>([]);
  const [rationale, setRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    creatorApi.listReviewsAndAppeals().then((res) => {
      setReviews(res.reviews);
      setAppeals(res.appeals);
    });
  }, []);

  const handleFileAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviews[0] || rationale.trim().length < 10) return;
    setSubmitting(true);
    try {
      const res = await creatorApi.createAppeal({
        strategy_id: reviews[0].strategy_id,
        review_id: reviews[0].id,
        rationale,
      });
      setAppeals((prev) => [res.appeal, ...prev]);
      setRationale('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-023"
        label="Review Feedback & Appeals"
        title="Review Feedback & Appeals"
        subtitle="Decisions and corrective actions from the Independent Review Board."
      />

      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-200">IRB Review Feedback</h2>
        {reviews.map((r) => (
          <div key={r.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-100">{r.strategy_name} ({r.id})</span>
              <span className="text-amber-300 uppercase font-semibold">{r.decision.replace('_', ' ')}</span>
            </div>
            <p className="text-xs text-slate-400">{r.summary}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200">File Appeal</h2>
        <form onSubmit={handleFileAppeal} className="space-y-3">
          <textarea
            required
            minLength={10}
            rows={3}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Provide supporting evidence or corrective action rationale (min 10 chars)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || reviews.length === 0}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Appeal'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-200">Appeal Dossiers</h2>
        {appeals.map((a) => (
          <div key={a.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-100">{a.strategy_name} ({a.id})</span>
              <span className="text-cyan-300 uppercase font-semibold">{a.status}</span>
            </div>
            <p className="text-xs text-slate-400">{a.rationale}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
