'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, Activity, ShieldCheck } from 'lucide-react';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { AccountContextSelector } from '@/components/subscriber/account-context-selector';
import {
  ProtectionBadge,
  RestrictionBadge,
} from '@/components/subscriber/status-badges';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';

export default function SubscriberOverviewPage() {
  const { activeAccount, subscriptions, positions, incidents, executions, isLiveBackend } = useSubscriberContext();
  const isModelA = activeAccount.custodyModel === 'MODEL_A';

  const accountSubs = subscriptions.filter((s) => s.accountId === activeAccount.id);
  const accountPositions = positions.filter((p) => p.accountId === activeAccount.id);
  const openIncidents = incidents.filter((i) => i.status !== 'RESOLVED');

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}

      {/* Header + Account Context */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase text-slate-100">
            Subscriber Control Centre
          </h1>
          <p className="text-xs text-slate-400">
            Operational safety, capital attribution, and automated strategy participation.
          </p>
        </div>
        <AccountContextSelector />
      </div>

      {/* Safety-First Incident / Protection Banner */}
      {openIncidents.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {openIncidents[0].id} · {openIncidents[0].title}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{openIncidents[0].summary}</p>
            </div>
          </div>
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 shrink-0"
          >
            Inspect Incident <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Top Financial Metrics (Model A vs Model B) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">
            {isModelA ? 'Exchange Account Equity' : 'Pool Entitlement Value'}
          </p>
          <p className="text-2xl font-black tabular-nums text-slate-100 mt-1">
            ${activeAccount.equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {isModelA ? `${activeAccount.exchange} (${activeAccount.maskedKeyId})` : `${activeAccount.poolUnits?.toLocaleString()} units @ $${activeAccount.poolNav?.toFixed(4)} NAV`}
          </p>
        </div>

        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Allocated Capital</p>
          <p className="text-2xl font-black tabular-nums text-cyan-400 mt-1">
            ${activeAccount.allocatedCapital.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Reserved: ${activeAccount.reservedCapital.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Available Capital</p>
          <p className="text-2xl font-black tabular-nums text-emerald-400 mt-1">
            ${activeAccount.availableCapital.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Currency: {activeAccount.currency}</p>
        </div>

        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Active Participations</p>
          <p className="text-2xl font-black tabular-nums text-slate-100 mt-1">
            {accountSubs.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Open Positions: {accountPositions.length}
          </p>
        </div>
      </div>

      {/* Active Subscriptions & Open Positions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              My Strategies ({accountSubs.length})
            </h2>
            <Link href="/strategies" className="text-xs font-semibold text-cyan-400 hover:underline">
              Manage all
            </Link>
          </div>
          <div className="space-y-3">
            {accountSubs.map((sub) => (
              <Link
                key={sub.id}
                href={`/strategies/${sub.id}`}
                className="block bg-[#1E293B]/60 hover:bg-[#1E293B] border border-slate-700/60 rounded-lg p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-100">{sub.strategyName}</span>
                  <div className="flex items-center gap-2">
                    <RestrictionBadge restriction={sub.restriction} />
                    <ProtectionBadge state={sub.protectionState} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 mt-2 tabular-nums">
                  <span>Intent: {sub.intent.replace(/_/g, ' ')}</span>
                  <span className={sub.subscriberPnl >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                    {sub.subscriberPnl >= 0 ? '+' : ''}${sub.subscriberPnl.toFixed(2)} ({sub.subscriberReturnPct}%)
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              {isModelA ? 'Open Exchange Positions' : 'Pool Exposure Context'}
            </h2>
            <span className="text-xs text-slate-400">Position actions unavailable in preview</span>
          </div>
          {accountPositions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {isModelA
                ? 'No open positions on this exchange account.'
                : 'Model B exposure is represented by your 25,000 pool units above.'}
            </p>
          ) : (
            <div className="space-y-3">
              {accountPositions.map((pos) => (
                <article
                  key={pos.id}
                  className="block rounded-lg border border-slate-700/60 bg-[#1E293B]/60 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-100">
                      {pos.instrument} · {pos.direction} ({pos.quantity})
                    </span>
                    <ProtectionBadge state={pos.protectionState} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-2 tabular-nums">
                    <span>Entry: ${pos.entryPrice.toLocaleString()} → Mark: ${pos.currentPrice.toLocaleString()}</span>
                    <span className={pos.unrealizedPnl >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                      {pos.unrealizedPnl >= 0 ? '+' : ''}${pos.unrealizedPnl.toFixed(2)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Executions */}
      <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            Recent Executions
          </h2>
          <Link href="/executions" className="text-xs font-semibold text-cyan-400 hover:underline">
            Execution history
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <caption className="sr-only">Illustrative sample execution records</caption>
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th scope="col" className="py-2">Correlation</th>
                <th scope="col" className="py-2">Strategy</th>
                <th scope="col" className="py-2">Instrument</th>
                <th scope="col" className="py-2">Side</th>
                <th scope="col" className="py-2">Qty</th>
                <th scope="col" className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {executions.map((ex) => (
                <tr key={ex.id}>
                  <td className="py-2.5 font-mono text-cyan-400">{ex.correlationId}</td>
                  <td className="py-2.5 text-slate-200">{ex.strategyName}</td>
                  <td className="py-2.5">{ex.instrument}</td>
                  <td className="py-2.5 font-bold">{ex.side}</td>
                  <td className="py-2.5">{ex.filledQty}/{ex.requestedQty}</td>
                  <td className="py-2.5 font-semibold text-slate-300">{ex.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
