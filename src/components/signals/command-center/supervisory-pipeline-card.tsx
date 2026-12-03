"use client";

import { ShieldCheck } from "lucide-react";
import { SignalRecord, SignalsTab } from "@/components/signals/signals-types";

interface SupervisoryPipelineCardProps {
  records: SignalRecord[];
  onNavigateTab: (tab: SignalsTab) => void;
}

export function SupervisoryPipelineCard({ records, onNavigateTab }: SupervisoryPipelineCardProps) {
  const counts = {
    PENDING: records.filter((r) => r.supervisory.decision === "PENDING").length,
    APPROVED: records.filter((r) => r.supervisory.decision === "APPROVED").length,
    REJECTED: records.filter((r) => r.supervisory.decision === "REJECTED").length,
    SUPPRESSED: records.filter((r) => r.supervisory.decision === "SUPPRESSED").length,
    UNKNOWN: records.filter((r) => r.supervisory.decision === "UNKNOWN").length,
  };

  return (
    <section className="rounded-lg bg-[#111C2D] border border-[#243349] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
          Supervisory Pipeline
        </h2>
        <button
          type="button"
          onClick={() => onNavigateTab("supervision")}
          className="text-[11px] text-cyan-400 hover:underline"
        >
          Open Queue
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
        {(Object.entries(counts) as [keyof typeof counts, number][]).map(([key, val]) => (
          <div
            key={key}
            className="p-2.5 rounded-md bg-[#0D1624] border border-[#243349] flex flex-col justify-between"
          >
            <span className="text-[10px] font-mono text-slate-400">{key}</span>
            <span className="text-base font-bold font-mono tabular-nums text-slate-100 mt-1">
              {records.length > 0 ? val : "—"}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
