'use client';

import React, { useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

export default function ReviewerHistoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    reviewerApi.getAuditLog({ q }).then((res) => setItems(res.items));
  }, [q]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Decision Audit Log</h1>
        <p className="text-xs text-slate-400">Immutable governance history.</p>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search event ID, record or rationale…"
        className="w-full max-w-md px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs"
      />
      <div className="rounded-xl border border-slate-800 bg-[#0F1521] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr><th className="p-3">ID</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Record</th><th className="p-3">Outcome</th><th className="p-3">Rationale</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((e) => (
              <tr key={e.id}>
                <td className="p-3 font-mono">{e.id}</td>
                <td className="p-3">{e.actor}</td>
                <td className="p-3">{e.action}</td>
                <td className="p-3 font-mono">{e.record}</td>
                <td className="p-3">{e.outcome}</td>
                <td className="p-3 text-slate-400">{e.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
