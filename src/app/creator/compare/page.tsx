'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import type { BacktestRun } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorBacktestComparePage() {
  const [backtests, setBacktests] = useState<BacktestRun[]>([]);
  const [runA, setRunA] = useState('');
  const [runB, setRunB] = useState('');

  useEffect(() => {
    creatorApi.listBacktests().then((res) => {
      setBacktests(res.backtests);
      if (res.backtests.length >= 2) {
        setRunA(res.backtests[0].id);
        setRunB(res.backtests[1].id);
      }
    });
  }, []);

  const a = backtests.find((b) => b.id === runA);
  const b = backtests.find((x) => x.id === runB);
  const datasetMismatch = Boolean(a && b && a.dataset !== b.dataset);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-012"
        label="Backtest Comparison"
        title="Backtest Comparison"
        subtitle="Compare compatible runs side by side. Incompatible datasets are flagged."
      />

      <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Baseline Run (A)
            </label>
            <select
              value={runA}
              onChange={(e) => setRunA(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-xs text-slate-100"
            >
              {backtests.map((bt) => (
                <option key={bt.id} value={bt.id}>
                  {bt.id} — {bt.strategy_name} ({bt.version} · {bt.dataset})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Candidate Run (B)
            </label>
            <select
              value={runB}
              onChange={(e) => setRunB(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0E1626] px-3 py-2 text-xs text-slate-100"
            >
              {backtests.map((bt) => (
                <option key={bt.id} value={bt.id}>
                  {bt.id} — {bt.strategy_name} ({bt.version} · {bt.dataset})
                </option>
              ))}
            </select>
          </div>
        </div>

        {datasetMismatch && (
          <div className="flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Dataset mismatch detected ({a?.dataset} vs {b?.dataset}). Direct metric comparison may not be apples-to-apples.
            </span>
          </div>
        )}

        {a && b ? (
          <div className="overflow-x-auto border-t border-slate-400/15 pt-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-400/15">
                  <th className="py-2 pr-4">Metric</th>
                  <th className="py-2 px-4 text-cyan-400">{a.id} ({a.version})</th>
                  <th className="py-2 px-4 text-slate-200">{b.id} ({b.version})</th>
                  <th className="py-2 pl-4">Delta (B - A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Dataset</td>
                  <td className="py-3 px-4 text-slate-200">{a.dataset}</td>
                  <td className="py-3 px-4 text-slate-200">{b.dataset}</td>
                  <td className="py-3 pl-4 text-slate-400">{datasetMismatch ? 'Mismatch' : 'Aligned'}</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Sharpe Ratio</td>
                  <td className="py-3 px-4 font-semibold text-slate-100">{a.sharpe.toFixed(2)}</td>
                  <td className="py-3 px-4 font-semibold text-slate-100">{b.sharpe.toFixed(2)}</td>
                  <td className="py-3 pl-4 font-mono text-cyan-400">{(b.sharpe - a.sharpe >= 0 ? '+' : '')}{(b.sharpe - a.sharpe).toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-slate-400">CAGR</td>
                  <td className="py-3 px-4 text-emerald-400">{a.cagr.toFixed(1)}%</td>
                  <td className="py-3 px-4 text-emerald-400">{b.cagr.toFixed(1)}%</td>
                  <td className="py-3 pl-4 font-mono text-emerald-400">{(b.cagr - a.cagr >= 0 ? '+' : '')}{(b.cagr - a.cagr).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Max Drawdown</td>
                  <td className="py-3 px-4 text-rose-400">{a.max_drawdown.toFixed(1)}%</td>
                  <td className="py-3 px-4 text-rose-400">{b.max_drawdown.toFixed(1)}%</td>
                  <td className="py-3 pl-4 font-mono text-slate-300">{(b.max_drawdown - a.max_drawdown >= 0 ? '+' : '')}{(b.max_drawdown - a.max_drawdown).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Win Rate</td>
                  <td className="py-3 px-4 text-slate-200">{a.win_rate.toFixed(1)}%</td>
                  <td className="py-3 px-4 text-slate-200">{b.win_rate.toFixed(1)}%</td>
                  <td className="py-3 pl-4 font-mono text-slate-300">{(b.win_rate - a.win_rate >= 0 ? '+' : '')}{(b.win_rate - a.win_rate).toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-400">
            At least two backtest runs are required to compare.
          </div>
        )}
      </div>
    </div>
  );
}
