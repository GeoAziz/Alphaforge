'use client';

import { useState } from 'react';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { subscriberApi } from '@/lib/subscriber/api';

export default function ExchangeAccountsPage() {
  const { accounts, isLiveBackend, refresh } = useSubscriberContext();
  const modelAAccounts = accounts.filter((a) => a.custodyModel === 'MODEL_A');
  const [keyLabel, setKeyLabel] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRevoke = async (accountId: string) => {
    setBusyId(accountId);
    setError(null);
    try {
      await subscriberApi.revokeExchange(accountId);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke exchange key');
    } finally {
      setBusyId(null);
    }
  };

  const handleReconnect = async (accountId: string, exchange: string) => {
    if (!keyLabel.trim()) return;
    setBusyId(accountId);
    setError(null);
    try {
      await subscriberApi.connectExchange({
        accountId,
        exchange,
        apiKeyLabel: keyLabel.trim(),
        permissionsScope: ['READ', 'TRADE'],
      });
      setKeyLabel('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect exchange key');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Exchange Accounts (Model A)</h1>
        <p className="text-xs text-slate-400">
          Trade-only + read API keys only. Keys with withdrawal or transfer permissions are rejected (D-12).
        </p>
      </div>

      {!isLiveBackend && <DemoDataNotice />}

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {modelAAccounts.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-5 text-sm text-slate-400">
            No Model A exchange accounts found.
          </div>
        ) : modelAAccounts.map((acc) => (
          <div key={acc.id} className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-100">{acc.label}</p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {acc.exchange} · {acc.maskedKeyId} · Status: {acc.connectionStatus}
                </p>
              </div>
              {acc.connectionStatus === 'CONNECTED' ? (
                <button
                  type="button"
                  disabled={!isLiveBackend || busyId === acc.id}
                  onClick={() => void handleRevoke(acc.id)}
                  className="px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold uppercase hover:bg-red-500/25 disabled:opacity-50"
                >
                  Revoke Key
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Trade-only key label"
                    value={keyLabel}
                    onChange={(e) => setKeyLabel(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-[#0B1220] px-3 py-2 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={!isLiveBackend || busyId === acc.id || !keyLabel.trim()}
                    onClick={() => void handleReconnect(acc.id, acc.exchange ?? 'Kraken Pro')}
                    className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold uppercase hover:bg-cyan-400 disabled:opacity-50"
                  >
                    Reconnect
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
