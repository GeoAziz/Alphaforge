'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { ReviewFeedback } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function NewAppealPage() {
  const router = useRouter();
  const { showToast } = useCreatorContext();
  const [reviews, setReviews] = useState<ReviewFeedback[]>([]);
  const [selectedReviewId, setSelectedReviewId] = useState('');
  const [rationale, setRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    creatorApi.listReviewsAndAppeals().then((res) => {
      setReviews(res.reviews);
      if (res.reviews[0]) setSelectedReviewId(res.reviews[0].id);
    });
  }, []);

  const selectedReview = reviews.find((r) => r.id === selectedReviewId) ?? reviews[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview || rationale.trim().length < 10) return;
    setSubmitting(true);
    try {
      await creatorApi.createAppeal({
        strategy_id: selectedReview.strategy_id,
        review_id: selectedReview.id,
        rationale,
      });
      showToast('Appeal dossier filed with the IRB', 'success');
      router.push('/creator/appeals');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <ScreenHeader
        code="CR-024"
        label="Appeal Submission"
        status="amber"
        title="File Appeal"
        subtitle="Submit supporting quantitative evidence or corrective action rationale for an IRB decision."
      />

      <form onSubmit={handleSubmit} className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Review Decision
          </label>
          <select
            value={selectedReviewId}
            onChange={(e) => setSelectedReviewId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-sm text-slate-100"
          >
            {reviews.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {r.strategy_name} ({r.decision})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Appeal Rationale (min 10 characters)
          </label>
          <textarea
            required
            minLength={10}
            rows={4}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Describe the corrective measures or out-of-sample evidence addressing the IRB findings..."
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
            disabled={submitting || !selectedReview}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400 disabled:opacity-50"
          >
            <Scale className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Appeal'}
          </button>
        </div>
      </form>
    </div>
  );
}
