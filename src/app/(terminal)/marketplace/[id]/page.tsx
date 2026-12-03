'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { mockMarketplaceStrategies } from '@/data/mock-strategies';

export default function StrategyDetailsPage() {
  const params = useParams<{ id: string }>();
  const strategy = mockMarketplaceStrategies.find((item) => item.id === params?.id);

  if (!strategy) {
    return (
      <div className="space-y-4 p-6 text-slate-200 md:p-8">
        <h1 className="text-xl font-bold text-slate-100">Strategy preview unavailable</h1>
        <p className="text-sm text-slate-400">This identifier does not match a local preview listing.</p>
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-5 pb-24 text-slate-200 md:p-8">
      <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Marketplace
      </Link>

      <DemoDataNotice />

      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#111C2E] p-6 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-black uppercase text-slate-100">{strategy.name}</h1>
            <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
              Preview — unverified
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Provider preview: {strategy.creator} · Listing ID: <span className="font-mono">{strategy.id}</span>
          </p>
          <p className="max-w-3xl text-sm text-slate-300">{strategy.description}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/marketplace/compare"
            className="rounded-lg border border-slate-700 bg-[#1E293B] px-4 py-2 text-xs font-bold uppercase hover:bg-slate-700"
          >
            Compare strategies
          </Link>
          <Link
            href={`/marketplace/${strategy.id}/subscribe`}
            className="rounded-lg bg-cyan-500 px-5 py-2 text-xs font-black uppercase text-slate-950 hover:bg-cyan-400"
          >
            Review subscription
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Illustrative strategy metrics">
        {[
          { label: 'Preview return', value: `${strategy.roi}%` },
          { label: 'Preview drawdown', value: `${strategy.maxDrawdown}%` },
          { label: 'Preview win rate', value: `${strategy.winRate}%` },
          { label: 'Preview Sharpe ratio', value: strategy.sharpeRatio.toFixed(2) },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400">{metric.label}</p>
            <p className="mt-1 text-2xl font-black text-slate-100">{metric.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-xl border border-slate-800 bg-[#111C2E] p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">Evidence and terms</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          Backtest provenance, current strategy status, supported participation models, and binding fee terms are not verified in this preview.
        </p>
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            No account, payment, capital reservation, or trading operation is created from this page.
          </span>
        </div>
      </section>
    </div>
  );
}
