'use client';

import { ParticipationModelBadge } from '@/components/subscriber/status-badges';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function CapitalAllocationsPage() {
  const { subscriptions, isLiveBackend } = useSubscriberContext();

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Capital Allocations</h1>
        <p className="text-xs text-slate-400">Strategy-level capital commitments. Pending/unknown orders keep capital RESERVED.</p>
      </div>

      <div className="bg-[#111C2E] border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left tabular-nums">
          <thead className="bg-[#1E293B] text-slate-300">
            <tr>
              <th className="p-3.5">Strategy</th>
              <th className="p-3.5">Custody</th>
              <th className="p-3.5">Allocated</th>
              <th className="p-3.5">Subscriber P&L</th>
              <th className="p-3.5">Lifecycle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {subscriptions.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-400">No capital allocations recorded.</td></tr>
            ) : subscriptions.map((sub) => (
              <tr key={sub.id}>
                <td className="p-3.5 font-bold text-slate-100">{sub.strategyName}</td>
                <td className="p-3.5"><ParticipationModelBadge model={sub.custodyModel} /></td>
                <td className="p-3.5 text-cyan-400 font-bold">${sub.allocatedCapital.toLocaleString()}</td>
                <td className={`p-3.5 font-bold ${sub.subscriberPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {sub.subscriberPnl >= 0 ? '+' : ''}${sub.subscriberPnl.toFixed(2)}
                </td>
                <td className="p-3.5">{sub.lifecycle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
