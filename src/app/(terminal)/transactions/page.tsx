'use client';

import { ParticipationModelBadge } from '@/components/subscriber/status-badges';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function TransactionsPage() {
  const { transactions, isLiveBackend } = useSubscriberContext();

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Transactions & Ledger</h1>
        <p className="text-xs text-slate-400">
          Immutable financial activity ledger. Reversals appear as linked correction entries.
        </p>
      </div>

      <div className="bg-[#111C2E] border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left tabular-nums">
          <thead className="bg-[#1E293B] text-slate-300">
            <tr>
              <th className="p-3.5">Reference</th>
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Custody</th>
              <th className="p-3.5">Related Entity</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {transactions.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-400">No ledger transactions recorded.</td></tr>
            ) : transactions.map((tx) => (
              <tr key={tx.id}>
                <td className="p-3.5 font-mono text-cyan-400">{tx.id}</td>
                <td className="p-3.5 text-slate-400">
                  {new Date(tx.timestamp).toLocaleString('en-US', { timeZone: 'UTC' })} UTC
                </td>
                <td className="p-3.5 font-bold">{tx.type}</td>
                <td className="p-3.5"><ParticipationModelBadge model={tx.custodyModel} /></td>
                <td className="p-3.5">{tx.relatedEntity}</td>
                <td className={`p-3.5 font-bold ${tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {tx.amount >= 0 ? '+' : ''}${tx.amount.toFixed(2)} {tx.currency}
                </td>
                <td className="p-3.5">{tx.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
