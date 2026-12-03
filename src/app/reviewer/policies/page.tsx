'use client';

import React, { useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

export default function ReviewerPoliciesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    reviewerApi.getPolicies({ q, category }).then((res) => setItems(res.items));
  }, [q, category]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Policy &amp; Thresholds</h1>
        <p className="text-xs text-slate-400">Read-only governance reference.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search policies…" className="px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs">
          <option value="">All categories</option>
          <option value="Performance validation">Performance validation</option>
          <option value="Backtesting standards">Backtesting standards</option>
          <option value="Conflict of interest">Conflict of interest</option>
        </select>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {items.map((p) => (
          <div key={p.id} className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] text-xs space-y-2">
            <div className="flex justify-between"><span className="font-semibold text-sm">{p.title}</span><span className="font-mono text-cyan-400">{p.id} · {p.version}</span></div>
            <p className="text-slate-400">{p.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
