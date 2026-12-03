'use client';

import { Download, FileText } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { subscriberApi } from '@/lib/subscriber/api';

export default function StatementsPage() {
  const { subscriptions, isLiveBackend } = useSubscriberContext();
  const terminated = subscriptions.filter((s) => s.lifecycle === 'TERMINATED' || s.lifecycle === 'CLOSED');

  const handleDownloadMonthly = () => {
    const id = `AF-STMT-${new Date().toISOString().slice(0, 7)}`;
    window.open(subscriberApi.getStatementDownloadUrl(id), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 p-5 pb-24 text-slate-200 md:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-black uppercase text-slate-100">Statements & Reports</h1>
        <p className="text-sm text-slate-400">
          Monthly account statements and immutable subscription termination statements.
        </p>
      </header>

      {!isLiveBackend && <DemoDataNotice />}

      <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-800 bg-[#111C2E] p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <FileText className="h-6 w-6 shrink-0 text-cyan-400" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-100">Monthly Subscriber Statement</h2>
            <p className="text-xs text-slate-400">
              Includes Model A equity, Model B pool entitlement, and 30D TWR/MWR summary.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!isLiveBackend}
          onClick={handleDownloadMonthly}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-black uppercase text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" /> Download Statement
        </button>
      </section>

      {terminated.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-[#111C2E] p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase text-slate-100">Termination Statements</h2>
          <ul className="divide-y divide-slate-800 text-xs">
            {terminated.map((sub) => (
              <li key={sub.id} className="flex items-center justify-between py-2.5">
                <span>
                  <strong className="text-slate-100">{sub.strategyName}</strong> ({sub.id})
                </span>
                <span className="font-mono text-emerald-400">FINALIZED</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
