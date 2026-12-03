'use client';

import { useEffect, useState } from 'react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import { subscriberApi } from '@/lib/subscriber/api';
import { ConsentRecord } from '@/lib/subscriber/types';

export default function AccountSecurityPage() {
  const { isLiveBackend } = useSubscriberContext();
  const [consents, setConsents] = useState<ConsentRecord[]>([]);

  useEffect(() => {
    if (!isLiveBackend) return;
    void subscriberApi.listConsents().then(setConsents).catch(() => {});
  }, [isLiveBackend]);

  const handleAcceptDisclosure = async () => {
    const rec = await subscriberApi.recordConsent({ docType: 'RISK_DISCLOSURE', version: '2026.11' });
    setConsents((prev) => [...prev.filter((c) => c.id !== rec.id), rec]);
  };

  return (
    <div className="p-6 md:p-8 space-y-4 text-slate-200">
      <h1 className="text-2xl font-black uppercase text-slate-100">Security & Permissions</h1>
      {!isLiveBackend && <DemoDataNotice />}
      <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 text-xs space-y-3">
        <p className="text-slate-200 font-bold uppercase">Authentication & Consent Ledger (D-13 / D-14)</p>
        <p className="text-slate-400">
          Firebase Bearer token authentication is active. Versioned risk disclosures and mandates are recorded below.
        </p>
        <button
          type="button"
          disabled={!isLiveBackend}
          onClick={() => void handleAcceptDisclosure()}
          className="rounded bg-cyan-500 px-4 py-2 font-black uppercase text-slate-950 disabled:opacity-50"
        >
          Accept Risk Disclosure (v2026.11)
        </button>
        {consents.length > 0 && (
          <ul className="divide-y divide-slate-800 pt-2">
            {consents.map((c) => (
              <li key={c.id} className="py-2 flex justify-between">
                <span className="font-mono text-cyan-400">{c.docType} · v{c.version}</span>
                <span className="text-slate-400">{new Date(c.acceptedAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
