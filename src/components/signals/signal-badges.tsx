"use client";

import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  ShieldCheck,
  HelpCircle,
} from "lucide-react";
import {
  PredictionDirection,
  SupervisoryStatus,
  PublicationStatus,
  LifecycleStatus,
  OutcomeStatus,
  CheckResult,
} from "./signals-types";

export function SignalDirectionBadge({ direction }: { direction: PredictionDirection }) {
  const styles: Record<PredictionDirection, { cls: string; icon: React.ReactNode; label: string }> = {
    BUY: {
      cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      icon: <ArrowUpRight className="w-3.5 h-3.5" />,
      label: "BUY",
    },
    SELL: {
      cls: "bg-rose-500/15 text-rose-400 border-rose-500/30",
      icon: <ArrowDownRight className="w-3.5 h-3.5" />,
      label: "SELL",
    },
    HOLD: {
      cls: "bg-slate-500/15 text-slate-300 border-slate-500/30",
      icon: <Minus className="w-3.5 h-3.5" />,
      label: "HOLD",
    },
    INFERENCE_FAILED: {
      cls: "bg-rose-950/60 text-rose-300 border-rose-500/40",
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
      label: "INFERENCE_FAILED",
    },
  };
  const s = styles[direction];
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold tracking-wide", s.cls)}>
      {s.icon}
      {s.label}
    </span>
  );
}

export function SignalDecisionBadge({ decision }: { decision: SupervisoryStatus }) {
  const styles: Record<SupervisoryStatus, { cls: string; icon: React.ReactNode }> = {
    APPROVED: { cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", icon: <CheckCircle2 className="w-3 h-3" /> },
    REJECTED: { cls: "bg-rose-500/10 text-rose-400 border-rose-500/30", icon: <XCircle className="w-3 h-3" /> },
    PENDING: { cls: "bg-amber-500/10 text-amber-400 border-amber-500/30", icon: <Clock className="w-3 h-3" /> },
    SUPPRESSED: { cls: "bg-slate-700/40 text-slate-300 border-slate-600", icon: <Ban className="w-3 h-3" /> },
    UNKNOWN: { cls: "bg-slate-800 text-slate-400 border-slate-700", icon: <HelpCircle className="w-3 h-3" /> },
  };
  const s = styles[decision];
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium", s.cls)}>
      {s.icon}
      {decision}
    </span>
  );
}

export function SignalPublicationBadge({ status }: { status: PublicationStatus }) {
  if (status === "NOT_APPLICABLE") {
    return <span className="text-xs text-slate-500 font-mono">—</span>;
  }
  const isPub = status === "PUBLISHED";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium",
        isPub ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30" : "bg-slate-800 text-slate-400 border-slate-700"
      )}
    >
      <ShieldCheck className="w-3 h-3" />
      {status}
    </span>
  );
}

export function SignalLifecycleBadge({ status }: { status: LifecycleStatus }) {
  if (status === "NOT_APPLICABLE") {
    return <span className="text-xs text-slate-500 font-mono">—</span>;
  }
  const map: Record<Exclude<LifecycleStatus, "NOT_APPLICABLE">, string> = {
    ACTIVE: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    CLOSED: "bg-slate-700/50 text-slate-300 border-slate-600",
    EXPIRED: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    INVALIDATED: "bg-rose-500/10 text-rose-300 border-rose-500/30",
  };
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium", map[status])}>
      {status}
    </span>
  );
}

export function SignalOutcomeBadge({ status }: { status: OutcomeStatus }) {
  if (status === "NOT_APPLICABLE") {
    return <span className="text-xs text-slate-500 font-mono">—</span>;
  }
  const map: Record<Exclude<OutcomeStatus, "NOT_APPLICABLE">, string> = {
    NOT_EVALUATED: "bg-slate-800 text-slate-400 border-slate-700",
    WIN: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    LOSS: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    BREAKEVEN: "bg-slate-700/50 text-slate-300 border-slate-600",
    VOID: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium", map[status])}>
      {status === "NOT_EVALUATED" && <HelpCircle className="w-3 h-3" />}
      {status}
    </span>
  );
}

export function CheckStatusBadge({ result }: { result: CheckResult }) {
  const map: Record<CheckResult, string> = {
    PASS: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    FAIL: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    WARN: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    NOT_EVALUATED: "bg-slate-800 text-slate-400 border-slate-700",
  };
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold tracking-wide", map[result])}>
      {result}
    </span>
  );
}
