'use client';

import Link from 'next/link';
import { ProtectionBadge } from '@/components/subscriber/status-badges';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function PositionsPage() {
  const { positions, isLiveBackend } = useSubscriberContext();

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Positions</h1>
        <p className="text-xs text-slate-400">Open, exit-only, closing, and reconciled positions with independent protection state.</p>
      </div>

      <div className="bg-[#111C2E] border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left tabular-nums">
          <thead className="bg-[#1E293B] text-slate-300">
            <tr>
              <th className="p-3.5">Instrument</th>
              <th className="p-3.5">Strategy</th>
              <th className="p-3.5">Side</th>
              <th className="p-3.5">Qty</th>
              <th className="p-3.5">Entry / Mark</th>
              <th className="p-3.5">Unrealized P&L</th>
              <th className="p-3.5">Protection</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {positions.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-400">No positions recorded.</td>
              </tr>
            ) : positions.map((pos) => (
              <tr key={pos.id} className="hover:bg-[#1E293B]/40">
                <td className="p-3.5 font-bold text-cyan-400">
                  <Link href={`/portfolio/positions/${pos.id}`} className="hover:underline">
                    {pos.instrument}
                  </Link>
                </td>
                <td className="p-3.5">{pos.strategyName}</td>
                <td className="p-3.5 font-bold">{pos.direction}</td>
                <td className="p-3.5">{pos.quantity}</td>
                <td className="p-3.5">${pos.entryPrice.toLocaleString()} / ${pos.currentPrice.toLocaleString()}</td>
                <td className={`p-3.5 font-bold ${pos.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {pos.unrealizedPnl >= 0 ? '+' : ''}${pos.unrealizedPnl.toFixed(2)}
                </td>
                <td className="p-3.5"><ProtectionBadge state={pos.protectionState} /></td>
                <td className="p-3.5 font-semibold">{pos.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
