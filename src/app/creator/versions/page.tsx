'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitBranch, ArrowRight } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { StrategyVersion } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

interface VersionRow extends StrategyVersion {
  strategy_id: string;
  strategy_name: string;
}

export default function CreatorVersionsPage() {
  const { strategies } = useCreatorContext();
  const [rows, setRows] = useState<VersionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (strategies.length === 0) {
      setLoading(false);
      return;
    }
    Promise.all(
      strategies.map((s) =>
        creatorApi
          .getStrategy(s.id)
          .then((res) =>
            res.versions.map((v) => ({
              ...v,
              strategy_id: s.id,
              strategy_name: s.name,
            }))
          )
          .catch(() => [] as VersionRow[])
      )
    )
      .then((nested) => setRows(nested.flat()))
      .finally(() => setLoading(false));
  }, [strategies]);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-008"
        label="Strategy Versions Inventory"
        title="Strategy Versions"
        subtitle="Version history across all strategies. Historical versions are read-only."
      />

      <div className="overflow-x-auto rounded-[14px] border border-slate-400/15 bg-[#1E293B]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Strategy</th>
              <th className="px-4 py-3">Version</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sharpe</th>
              <th className="px-4 py-3">Max DD</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Workspace</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading strategy versions...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No versions found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={`${r.strategy_id}-${r.version}`} className="hover:bg-slate-400/[0.04]">
                  <td className="px-4 py-3 font-semibold text-slate-100">{r.strategy_name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-cyan-400">
                      <GitBranch className="h-3.5 w-3.5" />
                      {r.version}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-slate-400/20 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-100">{r.sharpe.toFixed(2)}</td>
                  <td className="px-4 py-3 text-rose-400">{r.max_drawdown.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-slate-400 max-w-xs truncate">{r.notes}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/creator/strategies/${r.strategy_id}`}
                      className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold"
                    >
                      Open <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
