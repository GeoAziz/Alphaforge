'use client';

import { useSubscriberContext } from './subscriber-context';
import { ParticipationModelBadge } from './status-badges';

export function AccountContextSelector() {
  const { accounts, activeAccount, setActiveAccountId, isLiveBackend } = useSubscriberContext();

  return (
    <div className="flex flex-wrap items-center gap-3 bg-[#111C2E] border border-slate-800 rounded-lg px-3 py-2">
      <label htmlFor="account-context-select" className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        Account
      </label>
      <select
        id="account-context-select"
        value={activeAccount.id}
        onChange={(e) => setActiveAccountId(e.target.value)}
        className="bg-[#1E293B] text-slate-100 text-xs font-semibold rounded px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-cyan-500"
      >
        {accounts.map((acc) => (
          <option key={acc.id} value={acc.id}>
            {acc.label} ({acc.custodyModel === 'MODEL_A' ? 'Exchange' : 'Pool'})
          </option>
        ))}
      </select>
      <ParticipationModelBadge model={activeAccount.custodyModel} />
      <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-200">
        {isLiveBackend ? 'Source not verified' : 'Demo fixture'}
      </span>
    </div>
  );
}
