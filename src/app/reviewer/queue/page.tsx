'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { reviewerApi, Submission } from '@/lib/reviewer-api';

export default function ReviewerQueuePage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [conflict, setConflict] = useState('');
  const [sortBy, setSortBy] = useState('submitted');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewerApi.listSubmissions({
        q, status, conflict, sort_by: sortBy, sort_dir: sortDir, page, page_size: pageSize,
      });
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [q, status, conflict, sortBy, sortDir, page, pageSize]);

  useEffect(() => { load(); }, [load]);

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(col); setSortDir('asc'); }
    setPage(1);
  };

  const handleClaim = async (id: string) => {
    try {
      await reviewerApi.claimSubmission(id);
      setMsg(`Claimed ${id}`);
      load();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleRelease = async (id: string) => {
    await reviewerApi.releaseSubmission(id);
    setMsg(`Released ${id} to pool`);
    load();
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Review Queue</h1>
          <p className="text-xs text-slate-400">Sorted, paginated submission queue with assignment controls.</p>
        </div>
        {msg && <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300">{msg}</div>}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search ID, strategy or creator…"
          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs"
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs">
          <option value="">All statuses</option>
          <option value="in-review">In Review</option>
          <option value="available">Available</option>
          <option value="changes-requested">Changes Requested</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select value={conflict} onChange={(e) => { setConflict(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-lg bg-[#0F1521] border border-slate-800 text-xs">
          <option value="">All conflicts</option>
          <option value="clear">Clear</option>
          <option value="potential">Potential</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0F1521] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort('id')}>Submission</th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort('creator')}>Creator</th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort('asset_class')}>Asset</th>
              <th className="p-3 cursor-pointer" onClick={() => toggleSort('sla_hours')}>SLA</th>
              <th className="p-3">Conflict</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr><td colSpan={7} className="p-4 text-slate-400">Loading…</td></tr>
            ) : items.map((s) => (
              <tr key={s.id} className="hover:bg-slate-800/40">
                <td className="p-3">
                  <Link href={`/reviewer/submissions/${s.id}`} className="font-mono text-cyan-400 hover:underline">{s.id}</Link>
                  <div className="text-slate-300">{s.name}</div>
                </td>
                <td className="p-3 text-slate-300">{s.creator}</td>
                <td className="p-3 text-slate-300">{s.asset_class}</td>
                <td className="p-3 font-mono">{s.sla_hours}h</td>
                <td className="p-3">{s.conflict}</td>
                <td className="p-3">{s.status}</td>
                <td className="p-3">
                  <div className="flex gap-1.5">
                    {s.assignment === 'pool' && s.conflict !== 'blocked' && (
                      <button onClick={() => handleClaim(s.id)} className="px-2 py-1 rounded bg-cyan-500 text-slate-950 font-medium">Claim</button>
                    )}
                    {s.assignment === 'me' && (
                      <button onClick={() => handleRelease(s.id)} className="px-2 py-1 rounded border border-slate-700 hover:bg-slate-800">Release</button>
                    )}
                    <Link href={`/reviewer/submissions/${s.id}`} className="px-2 py-1 rounded border border-slate-700 hover:bg-slate-800">Open</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div>Showing {items.length} of {total}</div>
        <div className="flex items-center gap-2">
          <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="px-2 py-1 rounded bg-[#0F1521] border border-slate-800">
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
          </select>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-2.5 py-1 rounded border border-slate-800 disabled:opacity-40">Prev</button>
          <span className="font-mono">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-2.5 py-1 rounded border border-slate-800 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}
