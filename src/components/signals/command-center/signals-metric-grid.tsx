"use client";

import { SignalRecord, SignalsTab } from "@/components/signals/signals-types";

interface SignalsMetricGridProps {
  records: SignalRecord[];
  onNavigateTab: (tab: SignalsTab) => void;
}

export function SignalsMetricGrid({ records, onNavigateTab }: SignalsMetricGridProps) {
  const hasRecords = records.length > 0;
  const activeCount = records.filter((r) => r.lifecycle.status === "ACTIVE").length;
  const publishedCount = records.filter((r) => r.publication.status === "PUBLISHED").length;
  const pendingCount = records.filter((r) => r.supervisory.decision === "PENDING").length;
  const suppressedCount = records.filter((r) => r.supervisory.decision === "SUPPRESSED").length;
  const evaluatedCount = records.filter((r) => r.outcome.status !== "NOT_EVALUATED").length;
  const warningCount = records.filter(
    (r) => r.provenance === "LEGACY_ADAPTED" || r.supervisory.decision === "UNKNOWN"
  ).length;

  const cards: {
    label: string;
    value: string | number;
    sub: string;
    accent?: string;
    tab: SignalsTab;
  }[] = [
    {
      label: "Active Signals",
      value: hasRecords ? activeCount : "Unavailable",
      sub: "Authoritative active lifecycle",
      accent: "text-cyan-400",
      tab: "discovery",
    },
    {
      label: "Published",
      value: hasRecords ? publishedCount : "Unavailable",
      sub: "Confirmed publication state",
      accent: "text-emerald-400",
      tab: "discovery",
    },
    {
      label: "Pending Supervision",
      value: hasRecords ? pendingCount : "Unavailable",
      sub: "Awaiting supervisory decision",
      accent: "text-amber-400",
      tab: "supervision",
    },
    {
      label: "Suppressed",
      value: hasRecords ? suppressedCount : "Unavailable",
      sub: "Confirmed suppressed records",
      accent: "text-slate-300",
      tab: "supervision",
    },
    {
      label: "Evaluated Outcomes",
      value: hasRecords ? evaluatedCount : "Unavailable",
      sub: "Completed outcome evaluations",
      accent: "text-slate-100",
      tab: "journal",
    },
    {
      label: "Data Warnings",
      value: hasRecords ? warningCount : "Unavailable",
      sub: "Legacy-adapted or unverified",
      accent: warningCount > 0 ? "text-amber-400" : "text-slate-300",
      tab: "overview",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {cards.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={() => onNavigateTab(c.tab)}
          className="text-left p-4 rounded-lg bg-[#111C2D] border border-[#334155] hover:border-cyan-500/40 transition-colors focus:outline-none focus:ring-1 focus:ring-cyan-500"
        >
          <p className="text-[11px] uppercase tracking-wider text-slate-400">{c.label}</p>
          <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${c.accent ?? "text-slate-100"}`}>
            {c.value}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">{c.sub}</p>
        </button>
      ))}
    </div>
  );
}
