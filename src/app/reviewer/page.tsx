'use client';

import React from 'react';
import Link from 'next/link';
import { useReviewer } from '@/components/reviewer/reviewer-context';

export default function ReviewerDashboardPage() {
  const { overview, loading, error, refresh } = useReviewer();

  if (loading) return <div className="text-sm text-slate-400">Loading Reviewer Studio…</div>;
  if (error) return <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 text-sm">{error}</div>;

  const kpis = overview?.kpis || {};
  const activity = overview?.recent_activity || [];
  const reviewer = overview?.reviewer;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Reviewer Dashboard</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {reviewer?.name} · {reviewer?.role} · {reviewer?.id}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs hover:bg-slate-800"
          >
            Refresh
          </button>
          <Link
            href="/reviewer/queue"
            className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-medium text-xs hover:bg-cyan-400"
          >
            Open Review Queue →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link href="/reviewer/queue" className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] hover:border-slate-700">
          <div className="text-xs text-slate-400">Pending Reviews</div>
          <div className="text-2xl font-semibold mt-1">{kpis.pending_reviews ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-1">{kpis.available_pool ?? 0} in pool</div>
        </Link>
        <Link href="/reviewer/appeals" className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] hover:border-slate-700">
          <div className="text-xs text-slate-400">Open Appeals</div>
          <div className="text-2xl font-semibold mt-1 text-amber-400">{kpis.open_appeals ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-1">Independent review</div>
        </Link>
        <Link href="/reviewer/history" className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] hover:border-slate-700">
          <div className="text-xs text-slate-400">Avg Turnaround</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">
            {kpis.avg_turnaround_days !== null && kpis.avg_turnaround_days !== undefined
              ? `${kpis.avg_turnaround_days} days`
              : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Calculated from decision records</div>
        </Link>
        <Link href="/reviewer/history" className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] hover:border-slate-700">
          <div className="text-xs text-slate-400">Decisions Issued</div>
          <div className="text-2xl font-semibold mt-1 text-cyan-400">{kpis.decisions_30d ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-1">Immutable audit trail</div>
        </Link>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0F1521] p-4">
        <h2 className="text-sm font-semibold mb-3">Recent Audit Activity</h2>
        <div className="divide-y divide-slate-800">
          {activity.map((e: any) => (
            <div key={e.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-medium text-slate-200">{e.action}</span>
                <span className="text-slate-400"> · {e.record}</span>
                <div className="text-[11px] text-slate-500 mt-0.5">{e.rationale}</div>
              </div>
              <span className="font-mono text-[11px] text-slate-400 shrink-0">{e.outcome}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
