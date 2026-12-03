'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Play, Activity, ShieldCheck } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { BacktestRun, CreatorStrategy, PaperTradingSession, StrategyVersion } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

type WorkspaceTab =
  | 'overview'
  | 'configuration'
  | 'hypothesis'
  | 'versions'
  | 'backtests'
  | 'paper'
  | 'analytics'
  | 'verification';

const TABS: { id: WorkspaceTab; label: string; code: string }[] = [
  { id: 'overview', label: 'Overview', code: 'CR-005' },
  { id: 'configuration', label: 'Configuration', code: 'CR-006' },
  { id: 'hypothesis', label: 'Hypothesis', code: 'CR-007' },
  { id: 'versions', label: 'Versions', code: 'CR-008' },
  { id: 'backtests', label: 'Backtests', code: 'CR-010' },
  { id: 'paper', label: 'Paper Trading', code: 'CR-013' },
  { id: 'analytics', label: 'Analytics', code: 'CR-015' },
  { id: 'verification', label: 'Verification', code: 'CR-018' },
];

export default function StrategyWorkspacePage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useCreatorContext();
  const [strategy, setStrategy] = useState<CreatorStrategy | null>(null);
  const [versions, setVersions] = useState<StrategyVersion[]>([]);
  const [backtests, setBacktests] = useState<BacktestRun[]>([]);
  const [sessions, setSessions] = useState<PaperTradingSession[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [selectedBacktest, setSelectedBacktest] = useState<BacktestRun | null>(null);
  const [runningBt, setRunningBt] = useState(false);
  const [startingPaper, setStartingPaper] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    creatorApi
      .getStrategy(params.id)
      .then((res) => {
        setStrategy(res.strategy);
        setVersions(res.versions);
        setBacktests(res.backtests);
        setSessions(res.paper_sessions);
        if (res.versions.length >= 2) {
          setCompareA(res.versions[0].version);
          setCompareB(res.versions[1].version);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) return <div className="text-sm text-slate-400">Loading strategy workspace...</div>;
  if (!strategy) return <div className="text-sm text-rose-400">Strategy not found.</div>;

  const currentTabMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0];
  const verA = versions.find((v) => v.version === compareA);
  const verB = versions.find((v) => v.version === compareB);

  const handleRunBacktest = async () => {
    setRunningBt(true);
    try {
      const res = await creatorApi.runBacktest({
        strategy_id: strategy.id,
        version: strategy.current_version,
        dataset: 'US_EQ_2020_2025',
      });
      setBacktests((prev) => [res.backtest, ...prev]);
      showToast(`Backtest ${res.backtest.id} completed`, 'success');
    } finally {
      setRunningBt(false);
    }
  };

  const handleStartPaper = async () => {
    setStartingPaper(true);
    try {
      const res = await creatorApi.startPaperSession({
        strategy_id: strategy.id,
        version: strategy.current_version,
      });
      setSessions((prev) => [res.session, ...prev]);
      showToast(`Paper session ${res.session.id} started`, 'success');
    } finally {
      setStartingPaper(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScreenHeader
        code={currentTabMeta.code}
        label={`Strategy · ${currentTabMeta.label}`}
        title={strategy.name}
        subtitle={`${strategy.type} · ${strategy.asset_class} · Current ${strategy.current_version} · Stage: ${strategy.stage.replace('_', ' ')}`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRunBacktest}
              disabled={runningBt}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-slate-400/25 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-[#253347] disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-cyan-400" />
              {runningBt ? 'Running...' : 'Run Backtest'}
            </button>
            <button
              type="button"
              onClick={handleStartPaper}
              disabled={startingPaper}
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-cyan-500 px-3 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400 disabled:opacity-50"
            >
              <Activity className="h-3.5 w-3.5" />
              {startingPaper ? 'Starting...' : 'Start Paper'}
            </button>
          </div>
        }
      />

      {/* Multi-tab Workspace Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-400/15">
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition ${
                active
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
              <div className="text-xs text-slate-400">Sharpe Ratio</div>
              <div className="mt-1 text-2xl font-bold text-cyan-400">{strategy.sharpe.toFixed(2)}</div>
            </div>
            <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
              <div className="text-xs text-slate-400">CAGR</div>
              <div className="mt-1 text-2xl font-bold text-emerald-400">{strategy.cagr.toFixed(1)}%</div>
            </div>
            <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
              <div className="text-xs text-slate-400">Max Drawdown</div>
              <div className="mt-1 text-2xl font-bold text-rose-400">{strategy.max_drawdown.toFixed(1)}%</div>
            </div>
            <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
              <div className="text-xs text-slate-400">Win Rate</div>
              <div className="mt-1 text-2xl font-bold text-slate-100">{strategy.win_rate.toFixed(1)}%</div>
            </div>
          </div>

          <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5">
            <h2 className="text-sm font-semibold text-slate-100 mb-2">Investment Hypothesis</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{strategy.hypothesis}</p>
          </div>
        </div>
      )}

      {activeTab === 'configuration' && (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">Strategy Configuration (CR-006)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
              <span className="text-slate-400 block">Strategy Type</span>
              <span className="mt-1 block font-semibold text-slate-100">{strategy.type}</span>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
              <span className="text-slate-400 block">Asset Universe</span>
              <span className="mt-1 block font-semibold text-slate-100">{strategy.asset_class}</span>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
              <span className="text-slate-400 block">Active Version</span>
              <span className="mt-1 block font-semibold text-cyan-400">{strategy.current_version}</span>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
              <span className="text-slate-400 block">Operational Status</span>
              <span className="mt-1 block font-semibold text-slate-100">{strategy.status}</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'hypothesis' && (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">Market Thesis &amp; Edge (CR-007)</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{strategy.hypothesis}</p>
          <p className="text-xs text-slate-400">
            Last updated: {strategy.updated_at}
          </p>
        </div>
      )}

      {activeTab === 'versions' && (
        <div className="space-y-6">
          <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">Strategy Versions (CR-008)</h2>
            <ul className="space-y-2">
              {versions.map((v) => (
                <li
                  key={v.version}
                  className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{v.version}</div>
                    <div className="text-xs text-slate-400">{v.notes}</div>
                  </div>
                  <span className="text-xs font-semibold text-cyan-400">Sharpe {v.sharpe.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </section>

          {versions.length >= 2 && (
            <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-100">Version Comparison (CR-009)</h2>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={compareA}
                    onChange={(e) => setCompareA(e.target.value)}
                    className="rounded-md border border-slate-700 bg-[#0E1626] px-2.5 py-1 text-slate-200"
                  >
                    {versions.map((v) => (
                      <option key={v.version} value={v.version}>
                        {v.version}
                      </option>
                    ))}
                  </select>
                  <span className="text-slate-500">vs</span>
                  <select
                    value={compareB}
                    onChange={(e) => setCompareB(e.target.value)}
                    className="rounded-md border border-slate-700 bg-[#0E1626] px-2.5 py-1 text-slate-200"
                  >
                    {versions.map((v) => (
                      <option key={v.version} value={v.version}>
                        {v.version}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {verA && verB && (
                <div className="grid grid-cols-3 gap-4 text-xs border-t border-slate-400/15 pt-3">
                  <div className="text-slate-400 font-semibold">Metric</div>
                  <div className="text-cyan-400 font-semibold">{verA.version}</div>
                  <div className="text-slate-200 font-semibold">{verB.version}</div>
                  <div className="text-slate-400">Sharpe</div>
                  <div className="text-slate-100">{verA.sharpe.toFixed(2)}</div>
                  <div className="text-slate-100">{verB.sharpe.toFixed(2)}</div>
                  <div className="text-slate-400">Max Drawdown</div>
                  <div className="text-rose-400">{verA.max_drawdown.toFixed(1)}%</div>
                  <div className="text-rose-400">{verB.max_drawdown.toFixed(1)}%</div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === 'backtests' && (
        <div className="space-y-4">
          <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5">
            <h2 className="text-sm font-semibold text-slate-100 mb-3">Backtest Runs (CR-010)</h2>
            <div className="space-y-2">
              {backtests.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBacktest(b)}
                  className="w-full text-left rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5 flex items-center justify-between text-xs hover:border-cyan-500/40"
                >
                  <span className="font-semibold text-slate-100">
                    {b.id} · {b.version} ({b.dataset})
                  </span>
                  <span className="text-emerald-400">
                    Sharpe {b.sharpe.toFixed(2)} · CAGR {b.cagr.toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          </div>

          {selectedBacktest && (
            <div className="rounded-[14px] border border-cyan-500/30 bg-[#1E293B] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-cyan-400">
                  CR-011 · Backtest Details — {selectedBacktest.id}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedBacktest(null)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Dataset</span>
                  <span className="font-semibold text-slate-100">{selectedBacktest.dataset}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Sharpe</span>
                  <span className="font-semibold text-cyan-400">{selectedBacktest.sharpe.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Max Drawdown</span>
                  <span className="font-semibold text-rose-400">{selectedBacktest.max_drawdown.toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Win Rate</span>
                  <span className="font-semibold text-slate-100">{selectedBacktest.win_rate.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'paper' && (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">Paper Trading Sessions (CR-013 / CR-014)</h2>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-400">No paper-trading sessions yet. Start one from the header action.</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-100">
                      {p.id} · {p.version}
                    </div>
                    <div className="text-slate-400">
                      {p.days_active}d active · {p.signals_emitted} signals emitted
                    </div>
                  </div>
                  <span className="font-semibold text-cyan-400">PnL {p.pnl_pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Performance Analytics (CR-015)</h2>
            <Link href="/creator/analytics" className="text-xs text-cyan-400 hover:text-cyan-300">
              Open full analytics →
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            Sharpe {strategy.sharpe.toFixed(2)} · CAGR {strategy.cagr.toFixed(1)}% · Max Drawdown{' '}
            {strategy.max_drawdown.toFixed(1)}% · Win Rate {strategy.win_rate.toFixed(1)}%
          </p>
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            <span>Verification &amp; Publishing Readiness (CR-018)</span>
          </div>
          <p className="text-xs text-slate-400">
            Submit this strategy for Independent Review Board (IRB) evaluation or review its publishing gates.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/creator/submissions/new"
              className="rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-[#04141a] hover:bg-cyan-400"
            >
              Submit for Verification (CR-019)
            </Link>
            <Link
              href="/creator/publishing"
              className="rounded-lg border border-slate-400/25 bg-[#0E1626] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#253347]"
            >
              View Publishing Checklist
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
