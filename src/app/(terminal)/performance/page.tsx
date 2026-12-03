'use client';

import { useState } from 'react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

const periods = ['24H', '7D', '30D', '90D', 'YTD', 'ALL'] as const;

export default function PerformancePage() {
  const { performance, isLiveBackend } = useSubscriberContext();
  const [period, setPeriod] = useState<(typeof periods)[number]>('30D');
  const [scope, setScope] = useState<'portfolio' | 'strategy'>('portfolio');
  const [basis, setBasis] = useState<'net' | 'gross'>('net');

  const returnPct =
    scope === 'strategy'
      ? performance?.twrPct
      : basis === 'net'
      ? performance?.netReturnPct
      : performance?.grossReturnPct;

  return (
    <div className="space-y-6 p-5 pb-24 text-slate-200 md:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase text-slate-100">Performance</h1>
          <p className="text-sm text-slate-400">
            TWR (strategy comparison) and MWR (personal return) aligned to 00:00 UTC valuation boundaries.
          </p>
        </div>
        <label className="text-xs font-bold uppercase text-slate-300">
          Reporting period
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value as (typeof periods)[number])}
            className="mt-1 block min-h-11 w-full rounded-lg border border-slate-700 bg-[#1E293B] px-3 text-sm text-slate-100 sm:w-40"
          >
            {periods.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </header>

      {!isLiveBackend && <DemoDataNotice />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Performance scope">
          {(['portfolio', 'strategy'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={scope === value}
              onClick={() => setScope(value)}
              className={`min-h-11 rounded-lg border px-4 text-xs font-bold uppercase ${
                scope === value
                  ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {value === 'portfolio' ? 'Portfolio (MWR)' : 'Strategy (TWR)'}
            </button>
          ))}
        </div>

        <div className="flex gap-2" role="group" aria-label="Fee basis">
          {(['net', 'gross'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={basis === value}
              onClick={() => setBasis(value)}
              className={`min-h-11 rounded-lg border px-3 text-xs font-bold uppercase ${
                basis === value
                  ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums" aria-label="Performance metrics">
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">
            {scope === 'strategy' ? 'TWR Return' : `MWR Return (${basis.toUpperCase()})`}
          </p>
          <p className={`mt-1 text-2xl font-black ${(returnPct ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {returnPct !== undefined ? `${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(2)}%` : 'Unavailable'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Max Drawdown</p>
          <p className="mt-1 text-2xl font-black text-amber-300">
            {performance ? `-${performance.maxDrawdownPct.toFixed(2)}%` : 'Unavailable'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Fees & Funding</p>
          <p className="mt-1 text-2xl font-black text-slate-100">
            {performance ? `$${performance.totalFees.toFixed(2)}` : 'Unavailable'}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111C2E] p-6" aria-live="polite">
        <h2 className="text-sm font-bold uppercase text-slate-100">
          {scope === 'portfolio' ? 'Portfolio MWR' : 'Strategy TWR'} · {period} ({basis.toUpperCase()})
        </h2>
        <p className="mt-3 text-sm text-slate-400">
          {performance
            ? `Net P&L: $${performance.totalPnl.toFixed(2)} · Valuation boundary: ${performance.valuationBoundary}`
            : 'Connect to the live backend to view verified valuation time series.'}
        </p>
      </section>
    </div>
  );
}
