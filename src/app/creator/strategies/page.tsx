'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorStrategiesPage() {
  const { strategies } = useCreatorContext();
  const [stageFilter, setStageFilter] = useState<string>('all');

  const filtered =
    stageFilter === 'all' ? strategies : strategies.filter((s) => s.stage === stageFilter);

  return (
    <div>
      <ScreenHeader
        code="CR-003"
        label="My Strategies"
        title="My Strategies"
        subtitle={`All strategies across the development lifecycle. ${strategies.length} total, ${filtered.length} shown.`}
        actions={
          <Link
            href="/creator/strategies/new"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" /> Create Strategy
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {['all', 'draft', 'paper_trading', 'verification', 'published'].map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() => setStageFilter(stage)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
              stageFilter === stage
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            {stage.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <Link
            key={s.id}
            href={`/creator/strategies/${s.id}`}
            className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 transition hover:border-cyan-500/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-100">{s.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{s.type} · {s.asset_class}</p>
              </div>
              <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
                {s.current_version}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-400 line-clamp-2">{s.hypothesis}</p>
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400 capitalize">{s.stage.replace('_', ' ')}</span>
              <span className="font-semibold text-slate-200">Sharpe {s.sharpe.toFixed(2)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
