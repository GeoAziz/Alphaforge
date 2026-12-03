'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { mockMarketplaceStrategies } from '@/data/mock-strategies';

export default function CompareStrategiesPage() {
  const [firstId, setFirstId] = useState('');
  const [secondId, setSecondId] = useState('');
  const first = mockMarketplaceStrategies.find((strategy) => strategy.id === firstId);
  const second = mockMarketplaceStrategies.find((strategy) => strategy.id === secondId);

  const rows = [
    { label: 'Preview return', value: (strategy: typeof first) => strategy ? `${strategy.roi}%` : 'Not selected' },
    { label: 'Preview drawdown', value: (strategy: typeof first) => strategy ? `${strategy.maxDrawdown}%` : 'Not selected' },
    { label: 'Preview risk level', value: (strategy: typeof first) => strategy?.riskLevel ?? 'Not selected' },
    { label: 'Preview pricing model', value: (strategy: typeof first) => strategy?.pricingModel ?? 'Not selected' },
  ];

  return (
    <div className="space-y-6 p-5 pb-24 text-slate-200 md:p-8">
      <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Marketplace
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-black uppercase text-slate-100">Compare Strategies</h1>
        <p className="text-sm text-slate-400">Choose local previews for a side-by-side, non-authoritative comparison.</p>
      </header>

      <DemoDataNotice />

      <div className="grid gap-4 md:grid-cols-2">
        {[firstId, secondId].map((value, index) => (
          <div key={index}>
            <label htmlFor={`strategy-${index + 1}`} className="mb-2 block text-xs font-bold uppercase text-slate-300">
              Strategy {index + 1}
            </label>
            <select
              id={`strategy-${index + 1}`}
              value={value}
              onChange={(event) => index === 0 ? setFirstId(event.target.value) : setSecondId(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-700 bg-[#1E293B] px-3 text-sm text-slate-100"
            >
              <option value="">Select a preview strategy</option>
              {mockMarketplaceStrategies.map((strategy) => (
                <option key={strategy.id} value={strategy.id}>{strategy.name}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {first && second && first.id === second.id ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100" role="alert">
          Select two different strategies to compare.
        </p>
      ) : first && second ? (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#111C2E]">
          <table className="w-full min-w-[36rem] text-left text-xs tabular-nums">
            <caption className="sr-only">Illustrative comparison of two strategy previews</caption>
            <thead className="bg-[#1E293B] text-slate-300">
              <tr>
                <th scope="col" className="p-4 uppercase">Metric</th>
                <th scope="col" className="p-4 font-bold text-cyan-400">{first.name}</th>
                <th scope="col" className="p-4 font-bold text-cyan-400">{second.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="p-4 font-semibold text-slate-400">{row.label}</th>
                  <td className="p-4 text-slate-100">{row.value(first)}</td>
                  <td className="p-4 text-slate-100">{row.value(second)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-8 text-center text-sm text-slate-400" role="status">
          Select two different previews to see a comparison. No production listing data is loaded.
        </div>
      )}
    </div>
  );
}
