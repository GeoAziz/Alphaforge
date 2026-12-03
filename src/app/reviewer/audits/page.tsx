'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

export default function ReviewerAuditsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await reviewerApi.listListings();
    setItems(res.items);
    setKpis(res.kpis);
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (fn: (id: string) => Promise<any>, id: string, label: string) => {
    await fn(id);
    setMsg(`${label} recorded for ${id}.`);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Live Listing Audits</h1>
          <p className="text-xs text-slate-400">Flagging synchronizes status, severity, monitoring KPIs, and audit history.</p>
        </div>
        {msg && <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300">{msg}</div>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          ['Active Listings', kpis.active ?? 0],
          ['Open Audit Alerts', kpis.open_alerts ?? 0],
          ['Drawdown Breaches', kpis.dd_breaches ?? 0],
          ['Uptime Warnings', kpis.uptime_warnings ?? 0],
          ['Drift Alerts', kpis.drift_alerts ?? 0],
        ].map(([label, val]) => (
          <div key={String(label)} className="p-3.5 rounded-xl border border-slate-800 bg-[#0F1521]">
            <div className="text-[11px] text-slate-400">{label}</div>
            <div className="text-xl font-semibold mt-1">{val}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0F1521] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-3">Listing</th>
              <th className="p-3">Status</th>
              <th className="p-3">Severity</th>
              <th className="p-3">DD / Threshold</th>
              <th className="p-3">Uptime</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((l) => (
              <tr key={l.id}>
                <td className="p-3"><div className="font-mono text-cyan-400">{l.id}</div><div>{l.strategy}</div></td>
                <td className="p-3">{l.status}</td>
                <td className="p-3">{l.severity}</td>
                <td className="p-3 font-mono">{l.current_dd}% / {l.threshold_dd}%</td>
                <td className="p-3 font-mono">{l.signal_uptime}%</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => act(reviewerApi.flagListing, l.id, 'Audit flag')} className="px-2 py-1 rounded bg-amber-500 text-slate-950 font-medium">Flag</button>
                    <button onClick={() => act(reviewerApi.recommendSuspension, l.id, 'Suspension recommendation')} className="px-2 py-1 rounded border border-slate-700">Recommend Suspension</button>
                    <button onClick={() => act(reviewerApi.escalateListing, l.id, 'Escalation')} className="px-2 py-1 rounded border border-slate-700">Escalate</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
