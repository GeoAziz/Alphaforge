'use client';

import Link from 'next/link';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { ParticipationModelBadge } from '@/components/subscriber/status-badges';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';

export default function CapitalAccountsPage() {
  const { accounts, isLiveBackend } = useSubscriberContext();

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase text-slate-100">Capital & Accounts</h1>
          <p className="text-xs text-slate-400">
            Model A (Exchange-Owned) and Model B (Platform-Managed Pools) are strictly separated.
          </p>
        </div>
        <Link href="/capital/allocations" className="px-4 py-2 rounded-lg bg-[#1E293B] border border-slate-700 text-xs font-bold uppercase hover:bg-slate-700">
          View Allocations
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {accounts.map((acc) => (
          <div key={acc.id} className="bg-[#111C2E] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-100">{acc.label}</h2>
              <ParticipationModelBadge model={acc.custodyModel} />
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs tabular-nums">
              <div>
                <p className="text-slate-400 uppercase font-bold">Equity / Entitlement</p>
                <p className="text-xl font-black text-slate-100 mt-1">${acc.equity.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold">Available</p>
                <p className="text-xl font-black text-emerald-400 mt-1">${acc.availableCapital.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold">Allocated</p>
                <p className="text-sm font-bold text-cyan-400 mt-1">${acc.allocatedCapital.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold">Reserved (Pending)</p>
                <p className="text-sm font-bold text-amber-400 mt-1">${acc.reservedCapital.toLocaleString()}</p>
              </div>
            </div>
            {acc.custodyModel === 'MODEL_B' && acc.poolId && (
              <Link href={`/capital/pools/${acc.poolId}`} className="inline-block text-xs font-bold text-cyan-400 hover:underline">
                Open Pool Details →
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
