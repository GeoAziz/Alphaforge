"use client";

import { FileText, AlertCircle } from "lucide-react";
import { SignalRecord } from "@/components/signals/signals-types";

interface SignalEvidenceBreakdownProps {
  signal: SignalRecord;
}

export function SignalEvidenceBreakdown({ signal }: SignalEvidenceBreakdownProps) {
  const isLegacy = signal.provenance === "LEGACY_ADAPTED";

  return (
    <section className="rounded-lg bg-[#111827] border border-[#334155] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-cyan-400" />
          Evidence & Provenance
        </h3>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1E293B] text-slate-300 border border-[#334155]">
          {signal.provenance}
        </span>
      </div>

      {isLegacy ? (
        <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-200">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Source-observed evidence breakdown is unavailable for legacy-adapted records. Only model thesis is present.
          </span>
        </div>
      ) : (
        <p className="text-xs text-slate-400">
          Native 5-layer record verified. Feature snapshot:{" "}
          <span className="font-mono text-slate-200">
            {signal.prediction.feature_snapshot_id ?? "Unavailable"}
          </span>
        </p>
      )}
    </section>
  );
}
