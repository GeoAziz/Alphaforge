'use client';

import React, { use, useEffect, useState, useCallback } from 'react';
import { initializeFirebase } from '@/firebase';
import { onAuthStateChanged } from 'firebase/auth';

const MODULE_META: Record<string, { title: string; screens: string; endpoint: string }> = {
  users: { title: 'Users & Access', screens: 'AD-003 – AD-006', endpoint: '/api/admin/users' },
  reviewers: { title: 'Reviewer Governance', screens: 'AD-007 – AD-010', endpoint: '/api/admin/reviewers' },
  marketplace: { title: 'Marketplace Governance', screens: 'AD-011 – AD-014', endpoint: '/api/admin/marketplace/listings' },
  finance: { title: 'Financial Oversight', screens: 'AD-015 – AD-018', endpoint: '/api/admin/finance/ledger' },
  compliance: { title: 'Risk & Compliance', screens: 'AD-019 – AD-022', endpoint: '/api/kyc/admin/pending' },
  operations: { title: 'Incidents & Operations', screens: 'AD-023 – AD-026', endpoint: '/api/admin/operations/incidents' },
  audit: { title: 'Audit & Accountability', screens: 'AD-027 – AD-029', endpoint: '/api/admin/audit' },
  approvals: { title: 'Class C Two-Person Approval Queue', screens: 'ADM-DEC-003', endpoint: '/api/admin/approvals' },
  search: { title: 'Global Search', screens: 'AD-002', endpoint: '/api/admin/search' },
  settings: { title: 'Admin Settings', screens: 'AD-030', endpoint: '/api/admin/overview' },
};

export default function AdminModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = use(params);
  const meta = MODULE_META[module] || { title: module, screens: 'Admin', endpoint: '/api/admin/overview' };

  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = module === 'search' && filter ? `${meta.endpoint}?q=${encodeURIComponent(filter)}` : meta.endpoint;
      const { auth } = initializeFirebase();
      let user = auth.currentUser;
      if (!user) {
        user = await new Promise((resolve) => {
          const timer = setTimeout(() => { unsub(); resolve(null); }, 1500);
          const unsub = onAuthStateChanged(auth, (u) => { clearTimeout(timer); unsub(); resolve(u); });
        });
      }
      const token = user ? await user.getIdToken() : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      let res = await fetch(url, { credentials: 'include', headers });
      if (res.status === 401 && user) {
        const freshToken = await user.getIdToken(true);
        res = await fetch(url, {
          credentials: 'include',
          headers: { Authorization: `Bearer ${freshToken}` },
        });
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(`API ${res.status}: ${errBody.detail || res.statusText} (token: ${token ? 'present' : 'missing'})`);
      }
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load module data');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [meta.endpoint, module, filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = items.filter((row) =>
    !filter || JSON.stringify(row).toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">{meta.title}</h1>
          <p className="text-xs text-[#94A3B8]">
            Screens: {meta.screens} · Canonical API: <code>{meta.endpoint}</code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter records..."
            className="px-3 py-1.5 rounded-lg bg-[#0B1220] border border-[#334155] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06B6D4]"
          />
          <button
            onClick={loadData}
            className="px-3 py-1.5 rounded-lg bg-[#1E293B] border border-[#334155] hover:border-[#06B6D4] text-xs font-semibold"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div className="p-6 rounded-xl bg-[#111C2E] border border-[#334155] text-sm text-[#94A3B8]">
          Loading {meta.title}...
        </div>
      )}

      {!loading && error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          <strong>Authorization / API Notice:</strong> {error} (Fail-closed RBAC active).
        </div>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <div className="p-6 rounded-xl bg-[#111C2E] border border-dashed border-[#334155] text-sm text-[#94A3B8] text-center">
          No records found for {meta.title}.
        </div>
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[#334155] bg-[#111C2E]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0B1220]/60 text-xs uppercase text-[#94A3B8]">
              <tr>
                {Object.keys(filteredItems[0]).slice(0, 6).map((k) => (
                  <th key={k} className="px-4 py-3 font-semibold">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#334155]">
              {filteredItems.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/5">
                  {Object.keys(filteredItems[0]).slice(0, 6).map((k) => (
                    <td key={k} className="px-4 py-3 text-[#F8FAFC]">
                      {String(row[k] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
