'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function PoolDetailsPage() {
  const params = useParams<{ id: string }>();
  const { accounts, isLiveBackend } = useSubscriberContext();
  const poolAccount = accounts.find((a) => a.custodyModel === 'MODEL_B' && a.poolId === params?.id);

  return (
    <div className="space-y-6 p-5 pb-24 text-slate-200 md:p-8">
      <Link href="/capital" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Capital
      </Link>

      {!isLiveBackend && <DemoDataNotice />}

      <header className="space-y-2 rounded-xl border border-slate-800 bg-[#111C2E] p-6">
        <h1 className="text-2xl font-black uppercase text-slate-100">
          {poolAccount?.label ?? 'Pool Details'}
        </h1>
        <p className="text-xs text-slate-400">
          Pool identifier: <span className="font-mono">{params?.id}</span> · Freshness: {poolAccount?.freshness ?? 'UNKNOWN'}
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3 tabular-nums" aria-label="Pool valuation">
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Units</p>
          <p className="mt-1 text-2xl font-black text-slate-100">
            {poolAccount?.poolUnits !== undefined ? poolAccount.poolUnits.toLocaleString() : 'Unavailable'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">NAV per unit</p>
          <p className="mt-1 text-2xl font-black text-cyan-400">
            {poolAccount?.poolNav !== undefined ? `$${poolAccount.poolNav.toFixed(4)}` : 'Unavailable'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Entitlement</p>
          <p className="mt-1 text-2xl font-black text-emerald-400">
            {poolAccount ? `$${poolAccount.equity.toLocaleString()}` : 'Unavailable'}
          </p>
        </div>
      </section>
    </div>
  );
}
