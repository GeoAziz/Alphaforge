'use client';

import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { BacktestRun } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorBacktestingPage() {
  const { strategies } = useCreatorContext();
  const [backtests, setBacktests] = useState<BacktestRun[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    creatorApi.listBacktests().then((res) => {
      setBacktests(res.backtests);
      if (res.backtests.length >= 2) {
        setCompareIds([res.backtests[0].id, res.backtests[1].id]);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedStrategy && strategies.length > 0) {
      setSelectedStrategy(strategies[0].id);
    }
  }, [strategies, selectedStrategy]);

  const handleRun = async () => {
    if (!selectedStrategy) return;
    setRunning(true);
    try {
      const strat = strategies.find((s) => s.id === selectedStrategy);
      const res = await creatorApi.runBacktest({
        strategy_id: selectedStrategy,
        version: strat?.current_version ?? 'v1.0.0',
        dataset: 'US_EQ_2020_2025',
      });
      setBacktests((prev) => [res.backtest, ...prev]);
    } finally {
      setRunning(false);
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]
    );
  };

  const compared = backtests.filter((b) => compareIds.includes(b.id));
  const datasetMismatch = compared.length === 2 && compared[0].dataset !== compared[1].dataset;

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-012"
        label="Backtesting & Comparison"
        title="Backtesting"
        subtitle="Run out-of-sample backtests and compare compatible runs side by side."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedStrategy}
              onChange={(e) => setSelectedStrategy(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
            >
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRun}
              disabled={running || !selectedStrategy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" /> {running ? 'Running...' : 'Run Backtest'}
            </button>
          </div>
        }
      />

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F172A]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase">
            <tr>
              <th className="px-4 py-3">Compare</th>
              <th className="px-4 py-3">Run ID</th>
              <th className="px-4 py-3">Strategy</th>
              <th className="px-4 py-3">Version</th>
              <th className="px-4 py-3">Dataset</th>
              <th className="px-4 py-3">Sharpe</th>
              <th className="px-4 py-3">CAGR</th>
              <th className="px-4 py-3">Max DD</th>
              <th className="px-4 py-3">Win Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {backtests.map((b) => (
              <tr key={b.id} className="hover:bg-slate-900/50">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(b.id)}
                    onChange={() => toggleCompare(b.id)}
                    aria-label={`Compare ${b.id}`}
                  />
                </td>
                <td className="px-4 py-3 font-semibold text-cyan-300">{b.id}</td>
                <td className="px-4 py-3 text-slate-100">{b.strategy_name}</td>
                <td className="px-4 py-3 text-slate-400">{b.version}</td>
                <td className="px-4 py-3 text-slate-400">{b.dataset}</td>
                <td className="px-4 py-3 font-semibold text-slate-200">{b.sharpe.toFixed(2)}</td>
                <td className="px-4 py-3 text-emerald-400">{b.cagr.toFixed(1)}%</td>
                <td className="px-4 py-3 text-rose-400">{b.max_drawdown.toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-300">{b.win_rate.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {compared.length === 2 && (
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">Side-by-Side Backtest Comparison</h2>
            {datasetMismatch && (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                Dataset Mismatch
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs border-t border-slate-800 pt-3">
            <div className="text-slate-400 font-semibold">Metric</div>
            <div className="text-cyan-300 font-semibold">{compared[0].id} ({compared[0].version})</div>
            <div className="text-slate-300 font-semibold">{compared[1].id} ({compared[1].version})</div>
            <div className="text-slate-400">Sharpe</div>
            <div className="text-slate-100">{compared[0].sharpe.toFixed(2)}</div>
            <div className="text-slate-100">{compared[1].sharpe.toFixed(2)}</div>
            <div className="text-slate-400">CAGR</div>
            <div className="text-emerald-400">{compared[0].cagr.toFixed(1)}%</div>
            <div className="text-emerald-400">{compared[1].cagr.toFixed(1)}%</div>
            <div className="text-slate-400">Max Drawdown</div>
            <div className="text-rose-400">{compared[0].max_drawdown.toFixed(1)}%</div>
            <div className="text-rose-400">{compared[1].max_drawdown.toFixed(1)}%</div>
          </div>
        </section>
      )}
    </div>
  );
}
