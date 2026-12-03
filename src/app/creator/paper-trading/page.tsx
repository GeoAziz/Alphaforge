'use client';

import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { PaperTradingSession } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorPaperTradingPage() {
  const { strategies } = useCreatorContext();
  const [sessions, setSessions] = useState<PaperTradingSession[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    creatorApi.listPaperSessions().then((res) => setSessions(res.sessions));
  }, []);

  useEffect(() => {
    if (!selectedStrategy && strategies.length > 0) {
      setSelectedStrategy(strategies[0].id);
    }
  }, [strategies, selectedStrategy]);

  const handleStart = async () => {
    if (!selectedStrategy) return;
    setStarting(true);
    try {
      const strat = strategies.find((s) => s.id === selectedStrategy);
      const res = await creatorApi.startPaperSession({
        strategy_id: selectedStrategy,
        version: strat?.current_version ?? 'v1.0.0',
      });
      setSessions((prev) => [res.session, ...prev]);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-013"
        label="Paper Trading"
        title="Paper Trading"
        subtitle="All paper-trading sessions. Results are simulated, not live subscriber returns."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedStrategy}
              onChange={(e) => setSelectedStrategy(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
            >
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleStart}
              disabled={starting || !selectedStrategy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Activity className="h-3.5 w-3.5" /> {starting ? 'Starting...' : 'Start Session'}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sessions.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-100">{p.strategy_name}</div>
                <div className="text-xs text-slate-400">{p.id} · {p.version}</div>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                {p.status}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">Days Active</span>
                <span className="font-semibold text-slate-200">{p.days_active}d</span>
              </div>
              <div>
                <span className="text-slate-500 block">Sim PnL</span>
                <span className="font-semibold text-emerald-400">{p.pnl_pct.toFixed(1)}%</span>
              </div>
              <div>
                <span className="text-slate-500 block">Signals</span>
                <span className="font-semibold text-slate-200">{p.signals_emitted}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
