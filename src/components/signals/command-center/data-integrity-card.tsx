"use client";

import { Database } from "lucide-react";
import { SignalRecord } from "@/components/signals/signals-types";

interface DataIntegrityCardProps {
  records: SignalRecord[];
  lastSyncAt: string | null;
}

export function DataIntegrityCard({ records, lastSyncAt }: DataIntegrityCardProps) {
  const total = records.length;
  const nativeCount = records.filter((r) => r.provenance === "NATIVE").length;
  const legacyCount = records.filter((r) => r.provenance === "LEGACY_ADAPTED").length;
  const nativePct = total > 0 ? Math.round((nativeCount / total) * 100) : null;

  return (
    <section className="rounded-lg bg-[#111C2D] border border-[#243349] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          Data Integrity & Contract Coverage
        </h2>
        <span className="text-[11px] font-mono text-slate-400">
          {nativePct !== null ? `${nativePct}% Native (${nativeCount}/${total})` : "Unavailable"}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="p-2.5 rounded-md bg-[#0D1624] border border-[#243349]">
          <p className="text-[10px] text-slate-400">Native 5-Layer</p>
          <p className="text-base font-bold font-mono tabular-nums text-emerald-400 mt-1">
            {total > 0 ? nativeCount : "—"}
          </p>
        </div>
        <div className="p-2.5 rounded-md bg-[#0D1624] border border-[#243349]">
          <p className="text-[10px] text-slate-400">Legacy Adapted</p>
          <p className="text-base font-bold font-mono tabular-nums text-amber-400 mt-1">
            {total > 0 ? legacyCount : "—"}
          </p>
        </div>
        <div className="p-2.5 rounded-md bg-[#0D1624] border border-[#243349]">
          <p className="text-[10px] text-slate-400">Last Sync (UTC)</p>
          <p className="text-[11px] font-mono text-slate-200 mt-1.5 truncate">
            {lastSyncAt ? lastSyncAt.slice(11, 19) : "Unavailable"}
          </p>
        </div>
      </div>
    </section>
  );
}
