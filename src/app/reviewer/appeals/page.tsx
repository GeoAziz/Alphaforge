'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

export default function ReviewerAppealsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [outcome, setOutcome] = useState<'upheld' | 'overturned' | 'return'>('overturned');
  const [rationale, setRationale] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await reviewerApi.listAppeals();
    setItems(res.items);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleClaim = async (id: string) => {
    try {
      await reviewerApi.claimAppeal(id);
      setMsg(`Claimed ${id}`);
      load();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await reviewerApi.resolveAppeal(id, outcome, rationale);
      setMsg(`Resolved ${id} (${outcome}) and synchronized submission status.`);
      setSelected(null);
      setRationale('');
      load();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Appeals Queue</h1>
          <p className="text-xs text-slate-400">Independent appeal review with synchronized submission state.</p>
        </div>
        {msg && <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300">{msg}</div>}
      </div>

      <div className="grid gap-3">
        {items.map((a) => (
          <div key={a.id} className="p-4 rounded-xl border border-slate-800 bg-[#0F1521] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <div className="font-mono text-cyan-400">{a.id} · {a.submission_id}</div>
              <div className="font-medium text-sm mt-0.5">{a.strategy_name} ({a.creator})</div>
              <div className="text-slate-400 mt-1">Original: {a.original_decision} by {a.original_reviewer} · Status: <b>{a.status}</b></div>
              <div className="text-slate-500 mt-1">{a.grounds}</div>
            </div>
            <div className="flex gap-2">
              {a.assignment === 'pool' && a.status !== 'resolved' && (
                <button onClick={() => handleClaim(a.id)} className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-medium">Claim</button>
              )}
              {a.assignment === 'me' && a.status !== 'resolved' && (
                <button onClick={() => setSelected(a)} className="px-3 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-300">Resolve</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="p-4 rounded-xl border border-cyan-500/30 bg-[#0F1521] space-y-3 text-xs">
          <div className="font-semibold">Resolve Appeal {selected.id} (Submission {selected.submission_id})</div>
          <select value={outcome} onChange={(e) => setOutcome(e.target.value as any)} className="px-3 py-1.5 rounded-lg bg-[#0B0F17] border border-slate-800">
            <option value="upheld">Uphold Original</option>
            <option value="overturned">Overturn / Approve</option>
            <option value="return">Return for Additional Evidence</option>
          </select>
          <textarea
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Resolution rationale (min 20 chars)…"
            className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
          />
          <div className="flex gap-2">
            <button onClick={() => handleResolve(selected.id)} className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-medium">Confirm Resolution</button>
            <button onClick={() => setSelected(null)} className="px-3 py-1.5 rounded-lg border border-slate-700">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
