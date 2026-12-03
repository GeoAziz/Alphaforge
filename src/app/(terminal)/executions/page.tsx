'use client';

import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function ExecutionsPage() {
  const { executions, isLiveBackend } = useSubscriberContext();

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Execution History</h1>
        <p className="text-xs text-slate-400">
          Traceable order lifecycle linked by correlation ID. UNKNOWN executions lock blind retries until reconciled.
        </p>
      </div>

      <div className="bg-[#111C2E] border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left tabular-nums">
          <thead className="bg-[#1E293B] text-slate-300">
            <tr>
              <th className="p-3.5">Correlation ID</th>
              <th className="p-3.5">Signal ID</th>
              <th className="p-3.5">Strategy</th>
              <th className="p-3.5">Instrument</th>
              <th className="p-3.5">Side / Type</th>
              <th className="p-3.5">Filled / Req</th>
              <th className="p-3.5">Avg Price</th>
              <th className="p-3.5">Fees</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {executions.length === 0 ? (
              <tr><td colSpan={9} className="p-8 text-center text-slate-400">No executions recorded.</td></tr>
            ) : executions.map((ex) => (
              <tr key={ex.id}>
                <td className="p-3.5 font-mono text-cyan-400">{ex.correlationId}</td>
                <td className="p-3.5 font-mono text-slate-400">{ex.signalId}</td>
                <td className="p-3.5">{ex.strategyName}</td>
                <td className="p-3.5 font-bold">{ex.instrument}</td>
                <td className="p-3.5">{ex.side} · {ex.orderType}</td>
                <td className="p-3.5">{ex.filledQty} / {ex.requestedQty}</td>
                <td className="p-3.5">{ex.avgFillPrice ? `$${ex.avgFillPrice.toLocaleString()}` : '—'}</td>
                <td className="p-3.5">${ex.fees.toFixed(2)}</td>
                <td className="p-3.5 font-bold text-slate-200">{ex.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
