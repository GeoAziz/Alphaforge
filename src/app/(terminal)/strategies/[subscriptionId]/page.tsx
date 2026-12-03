'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Pause, Play, PowerOff } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import {
  ParticipationModelBadge,
  ProtectionBadge,
  RestrictionBadge,
} from '@/components/subscriber/status-badges';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function StrategyWorkspacePage() {
  const params = useParams<{ subscriptionId: string }>();
  const {
    accounts,
    subscriptions,
    isLiveBackend,
    updateSubscriptionIntent,
    updateAllocation,
    terminateSubscription,
  } = useSubscriberContext();

  const sub = subscriptions.find((subscription) => subscription.id === params.subscriptionId);
  const account = sub ? accounts.find((candidate) => candidate.id === sub.accountId) : undefined;

  const [allocPct, setAllocPct] = useState<string>(String(sub?.allocationPct ?? 25));
  const [capAmount, setCapAmount] = useState<string>(String(sub?.currencyCap ?? sub?.allocatedCapital ?? 5000));
  const [closeMode, setCloseMode] = useState<'MARKET_NOW' | 'GRACEFUL_EXIT'>('MARKET_NOW');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  if (!sub) {
    return (
      <div className="space-y-3 p-6 text-slate-200 md:p-8">
        <h1 className="text-xl font-bold text-slate-100">Subscription not found</h1>
        <p className="text-sm text-slate-400">
          This subscription does not exist in the active subscriber workspace.
        </p>
        <Link href="/strategies" className="text-xs text-cyan-400 hover:underline">
          ← Back to My Strategies
        </Link>
      </div>
    );
  }

  const formatMoney = (value: number) =>
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: account?.currency ?? 'USD',
    }).format(value);

  const isTerminated = sub.lifecycle === 'TERMINATED' || sub.lifecycle === 'CLOSED';
  const isPaused = sub.intent === 'PAUSED_BY_SUBSCRIBER';

  const handleTogglePause = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await updateSubscriptionIntent(sub.id, isPaused ? 'ENABLED' : 'PAUSED_BY_SUBSCRIBER');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update subscription intent');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setActionError(null);
    try {
      await updateAllocation(sub.id, Number(allocPct), Number(capAmount));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update allocation');
    } finally {
      setBusy(false);
    }
  };

  const handleTerminate = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await terminateSubscription(sub.id, closeMode);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to terminate subscription');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 p-4 pb-24 text-slate-200 sm:p-6 md:p-8">
      {!isLiveBackend && <DemoDataNotice />}

      <Link
        href="/strategies"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Back to My Strategies
      </Link>

      {actionError && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {actionError}
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#111C2E] p-5 md:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black uppercase text-slate-100 md:text-2xl">
              {sub.strategyName}
            </h1>
            <ParticipationModelBadge model={sub.custodyModel} />
            <RestrictionBadge restriction={sub.restriction} />
            <ProtectionBadge state={sub.protectionState} />
          </div>
          <p className="text-xs leading-6 text-slate-400">
            Account: <strong className="text-slate-200">{account?.label ?? 'Account'}</strong>
            {' · '}ID <span className="font-mono">{sub.id}</span>
            {' · '}Lifecycle: <strong className="text-slate-200">{sub.lifecycle}</strong>
            {' · '}Intent: <strong className="text-slate-200">{sub.intent.replace(/_/g, ' ')}</strong>
            {' · '}Entry permission: <strong className="text-slate-200">{sub.entryPermission}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || !isLiveBackend || isTerminated}
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-50"
          >
            {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-400" />}
            {isPaused ? 'Resume Entries' : 'Pause (EXIT_ONLY)'}
          </button>

          <select
            aria-label="Termination close mode"
            value={closeMode}
            disabled={busy || !isLiveBackend || isTerminated}
            onChange={(e) => setCloseMode(e.target.value as 'MARKET_NOW' | 'GRACEFUL_EXIT')}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 disabled:opacity-50"
          >
            <option value="MARKET_NOW">Market Close Now</option>
            <option value="GRACEFUL_EXIT">Graceful Exit-Only</option>
          </select>

          <button
            type="button"
            disabled={busy || !isLiveBackend || isTerminated}
            onClick={handleTerminate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
          >
            <PowerOff className="h-3.5 w-3.5" />
            Terminate
          </button>
        </div>
      </section>

      <section
        aria-label="Subscription metrics"
        className="grid grid-cols-1 gap-4 tabular-nums md:grid-cols-3"
      >
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Subscriber return</p>
          <p className={`mt-1 text-2xl font-black ${sub.subscriberReturnPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {sub.subscriberReturnPct >= 0 ? '+' : ''}
            {sub.subscriberReturnPct.toFixed(2)}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Strategy return</p>
          <p className="mt-1 text-2xl font-black text-slate-100">
            {sub.strategyReturnPct >= 0 ? '+' : ''}
            {sub.strategyReturnPct.toFixed(2)}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Effective allocation</p>
          <p className="mt-1 text-2xl font-black text-cyan-400">
            {formatMoney(sub.allocatedCapital)}
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSaveAllocation}
        className="rounded-xl border border-slate-800 bg-[#111C2E] p-5 space-y-4"
      >
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
            Hybrid Allocation Controls (D-04)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Effective allocation is min(equity × percentage, currency cap) within account safety buffer.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Allocation % (1–100)</span>
            <input
              type="number"
              min={1}
              max={100}
              step={1}
              value={allocPct}
              disabled={busy || !isLiveBackend || isTerminated}
              onChange={(e) => setAllocPct(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
            />
          </label>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Currency Cap ({account?.currency ?? 'USD'})</span>
            <input
              type="number"
              min={100}
              step={50}
              value={capAmount}
              disabled={busy || !isLiveBackend || isTerminated}
              onChange={(e) => setCapAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !isLiveBackend || isTerminated}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            Update Allocation
          </button>
        </div>
      </form>
    </div>
  );
}
