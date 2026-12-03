"use client";

import { SignalRecord, SignalsTab } from "@/components/signals/signals-types";

interface SignalPulseCardProps {
  records: SignalRecord[];
  onNavigateTab: (tab: SignalsTab) => void;
}

export function SignalPulseCard({ records, onNavigateTab }: SignalPulseCardProps) {
  const hasRecords = records.length > 0;
  const generated = records.length;
  const published = records.filter((r) => r.publication.status === "PUBLISHED").length;
  const pending = records.filter((r) => r.supervisory.decision === "PENDING").length;
  const rejectedOrSuppressed = records.filter(
    (r) => r.supervisory.decision === "REJECTED" || r.supervisory.decision === "SUPPRESSED"
  ).length;

  const items: { label: string; value: number | string; color: string; tab: SignalsTab }[] = [
    { label: "Generated", value: hasRecords ? generated : "Unavailable", color: "text-slate-100", tab: "discovery" },
    { label: "Published", value: hasRecords ? published : "Unavailable", color: "text-cyan-400", tab: "discovery" },
    { label: "Pending", value: hasRecords ? pending : "Unavailable", color: "text-amber-400", tab: "supervision" },
    { label: "Rejected / Suppressed", value: hasRecords ? rejectedOrSuppressed : "Unavailable", color: "text-rose-400", tab: "supervision" },
  ];

  return (
    <section className="rounded-lg bg-[#111C2D] border border-[#243349] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Signal Pulse
        </h2>
        <span className="text-[11px] font-mono text-slate-500">
          Distinct Lifecycle Counts
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigateTab(item.tab)}
            className="text-left p-3 rounded-md bg-[#0D1624] border border-[#243349] hover:border-cyan-500/40 transition-colors"
          >
            <p className="text-[11px] text-slate-400">{item.label}</p>
            <p className={`text-lg font-bold font-mono tabular-nums mt-1 ${item.color}`}>
              {item.value}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
