"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X, ArrowUpRight, ShieldAlert, Cpu, Clock } from "lucide-react";
import { AudienceMode, SignalRecord } from "./signals-types";
import {
  SignalDirectionBadge,
  SignalDecisionBadge,
  SignalPublicationBadge,
  SignalLifecycleBadge,
  SignalOutcomeBadge,
  CheckStatusBadge,
} from "./signal-badges";
import { SignalEvidenceBreakdown } from "./inspection/signal-evidence-breakdown";

interface SignalInspectionDrawerProps {
  signal: SignalRecord | null;
  audienceMode: AudienceMode;
  onClose: () => void;
}

export function SignalInspectionDrawer({
  signal,
  audienceMode,
  onClose,
}: SignalInspectionDrawerProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!signal) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [signal, onClose]);

  if (!signal) return null;

  const fmt = (val: number | null) =>
    val === null ? "Unavailable" : val.toLocaleString("en-US", { maximumFractionDigits: 4 });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1120]/60 backdrop-blur-[1px] motion-reduce:transition-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect signal ${signal.signal_id}`}
    >
      <aside
        className="w-full max-w-[480px] h-full bg-[#1E293B] border-l border-[#334155] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200 motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="p-5 border-b border-[#334155] bg-[#111827] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-100">
                  {signal.asset}
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-[#1E293B] text-slate-300 border border-[#334155]">
                  {signal.timeframe}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                {signal.signal_id}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close inspection drawer"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1E293B] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <SignalDirectionBadge direction={signal.prediction.direction} />
            <SignalDecisionBadge decision={signal.supervisory.decision} />
            <SignalPublicationBadge status={signal.publication.status} />
            <SignalLifecycleBadge status={signal.lifecycle.status} />
            <SignalOutcomeBadge status={signal.outcome.status} />
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Supervisory Warning if not approved/published */}
          {(signal.supervisory.decision !== "APPROVED" ||
            signal.publication.status !== "PUBLISHED") && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Not an Actionable Published Signal</p>
                <p className="text-amber-300/80 mt-0.5">
                  Supervisory: {signal.supervisory.decision} ({signal.supervisory.reason_code})
                </p>
              </div>
            </div>
          )}

          {/* Trade Structure */}
          <section className="rounded-lg bg-[#111827] border border-[#334155] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Trade Structure
              </h3>
              <span className="text-xs font-mono tabular-nums text-cyan-400">
                R:R {signal.trade.risk_reward !== null ? `${signal.trade.risk_reward}x` : "Unavailable"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm tabular-nums">
              <div>
                <p className="text-[11px] text-slate-400">Entry</p>
                <p className="font-semibold text-slate-100">{fmt(signal.trade.entry)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Stop-Loss</p>
                <p className="font-semibold text-rose-400">{fmt(signal.trade.stop_loss)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Take-Profit</p>
                <p className="font-semibold text-emerald-400">{fmt(signal.trade.take_profit)}</p>
              </div>
            </div>
          </section>

          {/* Model Thesis & Confidence */}
          <section className="rounded-lg bg-[#111827] border border-[#334155] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Model Thesis
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-200">
                Confidence:{" "}
                {signal.prediction.confidence !== null
                  ? `${signal.prediction.confidence}%`
                  : "NOT_EVALUATED"}
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {signal.prediction.thesis}
            </p>
          </section>

          {/* Evidence & Provenance */}
          <SignalEvidenceBreakdown signal={signal} />

          {/* Analyst / Operator Provenance & Supervisory Checks */}
          {(audienceMode === "analyst" || signal.supervisory.checks.length > 0) && (
            <section className="rounded-lg bg-[#111827] border border-[#334155] p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Supervisory Checks
              </h3>
              <div className="space-y-2">
                {signal.supervisory.checks.map((chk) => (
                  <div
                    key={chk.name}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-[#334155]/60 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-slate-200">{chk.name}</p>
                      <p className="text-[11px] text-slate-400">{chk.detail}</p>
                    </div>
                    <CheckStatusBadge result={chk.result} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {audienceMode === "analyst" && (
            <section className="rounded-lg bg-[#111827] border border-[#334155] p-4 space-y-2 text-xs">
              <h3 className="font-semibold uppercase tracking-wider text-slate-400">
                Model Provenance
              </h3>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <span className="text-slate-400">Model ID:</span>
                <span className="text-slate-200">{signal.prediction.model_id}</span>
                <span className="text-slate-400">Version:</span>
                <span className="text-slate-200">{signal.prediction.model_version}</span>
                <span className="text-slate-400">Inference ID:</span>
                <span className="text-slate-200 truncate">{signal.prediction.inference_id}</span>
                <span className="text-slate-400">Generated (UTC):</span>
                <span className="text-slate-200">{signal.prediction.generated_at}</span>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#334155] bg-[#111827] flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center gap-1 font-mono">
            <Clock className="w-3.5 h-3.5" />
            {new Date(signal.prediction.generated_at).toISOString().replace("T", " ").slice(0, 19)} UTC
          </span>
          <Link
            href={`/signals/evaluate`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 font-medium transition-colors"
          >
            Simulate / Evaluate
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
