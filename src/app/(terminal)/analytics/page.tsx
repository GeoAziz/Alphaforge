'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';

const periods = ['24H', '7D', '30D', '90D', 'YTD', 'ALL'] as const;

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<(typeof periods)[number]>('30D');
  const [scope, setScope] = useState<'portfolio' | 'strategy'>('portfolio');

  return (
    <div className="space-y-6 p-5 pb-24 md:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-black uppercase leading-none text-text-primary">Analytics</h1>
          <p className="text-sm text-text-secondary">
            Subscriber-specific analytics require verified account ownership, valuation, and performance data.
          </p>
        </div>
        <label className="text-xs font-bold uppercase text-text-secondary">
          Period
          <select
            value={period}
            onChange={(event) => {
              const nextPeriod = periods.find((value) => value === event.target.value);
              if (nextPeriod) setPeriod(nextPeriod);
            }}
            className="mt-1 block min-h-11 w-full rounded-lg border border-border-subtle bg-surface px-3 text-sm text-text-primary sm:w-40"
          >
            {periods.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </header>

      <DemoDataNotice />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Analytics scope">
        {(['portfolio', 'strategy'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={scope === value}
            onClick={() => setScope(value)}
            className={`min-h-11 rounded-lg border px-4 text-xs font-bold uppercase ${
              scope === value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border-subtle text-text-muted hover:text-text-primary'
            }`}
          >
            {value === 'portfolio' ? 'Portfolio' : 'Strategy'}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Analytics summaries">
        {['Return', 'Exposure', 'Activity'].map((label) => (
          <div key={label} className="rounded-xl border border-border-subtle bg-elevated/20 p-5">
            <p className="text-[10px] font-black uppercase text-text-muted">{label}</p>
            <p className="mt-2 text-xl font-black text-text-primary">Unavailable</p>
          </div>
        ))}
      </section>

      <section className="min-h-64 rounded-2xl border border-border-subtle bg-elevated/20 p-6" aria-live="polite">
        <div className="flex items-center gap-3">
          <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-black uppercase text-text-primary">
            {scope === 'portfolio' ? 'Portfolio' : 'Strategy'} analytics · {period}
          </h2>
        </div>
        <p className="mt-4 text-sm text-text-secondary">
          No verified analytics time series is loaded. Operational service metrics are not presented as subscriber investment performance.
        </p>
      </section>
    </div>
  );
}
