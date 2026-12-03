import { Signal } from "@/lib/types";

export type AudienceMode = "trader" | "analyst";
export type SignalsTab = "overview" | "discovery" | "supervision" | "history" | "journal";

export type TransportState = "CONNECTED" | "RECONNECTING" | "DISCONNECTED";
export type FreshnessState = "FRESH" | "STALE" | "UNKNOWN";

export type PredictionDirection = "BUY" | "SELL" | "HOLD" | "INFERENCE_FAILED";
export type SupervisoryStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUPPRESSED" | "UNKNOWN";
export type PublicationStatus = "UNPUBLISHED" | "PUBLISHED" | "NOT_APPLICABLE" | "UNKNOWN";
export type LifecycleStatus = "ACTIVE" | "EXPIRED" | "INVALIDATED" | "CLOSED" | "NOT_APPLICABLE";
export type OutcomeStatus = "NOT_EVALUATED" | "WIN" | "LOSS" | "BREAKEVEN" | "VOID" | "NOT_APPLICABLE";
export type CheckResult = "PASS" | "FAIL" | "WARN" | "NOT_EVALUATED";
export type ProvenanceSource = "NATIVE" | "LEGACY_ADAPTED";

export interface SupervisoryCheck {
  name: string;
  result: CheckResult;
  detail: string;
}

export interface SignalRecord {
  signal_id: string;
  asset: string;
  timeframe: string;
  strategy: string;
  provenance: ProvenanceSource;
  // Layer 1: Model Prediction
  prediction: {
    direction: PredictionDirection;
    confidence: number | null;
    thesis: string;
    model_id: string;
    model_version: string;
    inference_id: string;
    feature_snapshot_id: string | null;
    generated_at: string;
  };
  // Layer 2: Supervisory Decision
  supervisory: {
    decision: SupervisoryStatus;
    reason_code: string;
    decided_at: string | null;
    checks: SupervisoryCheck[];
  };
  // Layer 3: Published Signal
  publication: {
    status: PublicationStatus;
    published_at: string | null;
  };
  // Layer 4: Lifecycle State
  lifecycle: {
    status: LifecycleStatus;
    closed_at: string | null;
  };
  // Layer 5: Evaluated Outcome
  outcome: {
    status: OutcomeStatus;
    return_pct: number | null;
    evaluated_at: string | null;
    methodology_version: string;
  };
  // Trade Structure
  trade: {
    entry: number | null;
    stop_loss: number | null;
    take_profit: number | null;
    risk_reward: number | null;
  };
}

/**
 * Adapts legacy Signal records from api.signals.getLiveSignals() / WebSocket
 * into the 5-layer SignalRecord contract without fabricating missing fields.
 */
export function adaptLegacySignal(s: Signal): SignalRecord {
  const raw = s as unknown as Record<string, unknown>;
  const dir: PredictionDirection =
    s.direction === "LONG"
      ? "BUY"
      : s.direction === "SHORT"
      ? "SELL"
      : "HOLD";

  const isExpired = s.status === "expired";
  const ts =
    typeof raw.timestamp === "string"
      ? raw.timestamp
      : typeof raw.createdAt === "string"
      ? raw.createdAt
      : new Date().toISOString();
  const timeframe = typeof raw.timeframe === "string" ? raw.timeframe : "1H";
  const thesis =
    typeof raw.rationale === "string"
      ? raw.rationale
      : typeof raw.reasoning === "string"
      ? raw.reasoning
      : "No model thesis provided.";

  const entry = typeof s.entryPrice === "number" ? s.entryPrice : null;
  const sl = typeof s.stopLoss === "number" ? s.stopLoss : null;
  const tp = typeof s.takeProfit === "number" ? s.takeProfit : null;
  const rr =
    entry !== null && sl !== null && tp !== null && Math.abs(entry - sl) > 0
      ? Number((Math.abs(tp - entry) / Math.abs(entry - sl)).toFixed(2))
      : null;

  const nativeSupervisory = raw.supervisory as Partial<SignalRecord["supervisory"]> | undefined;
  const nativePublication = raw.publication as Partial<SignalRecord["publication"]> | undefined;
  const nativeOutcome = raw.outcome as Partial<SignalRecord["outcome"]> | undefined;
  const isNative = Boolean(nativeSupervisory?.decision && nativePublication?.status);

  const pnl = typeof s.pnlPercent === "number" ? s.pnlPercent : null;
  const derivedOutcomeStatus: OutcomeStatus =
    nativeOutcome?.status ??
    (pnl === null ? "NOT_EVALUATED" : pnl > 0 ? "WIN" : pnl < 0 ? "LOSS" : "BREAKEVEN");

  return {
    signal_id: s.id,
    asset: s.asset,
    timeframe,
    strategy: s.strategy,
    provenance: isNative ? "NATIVE" : "LEGACY_ADAPTED",
    prediction: {
      direction: dir,
      confidence: typeof s.confidence === "number" ? s.confidence : null,
      thesis,
      model_id: s.strategy || "AF-QUANT-CORE",
      model_version:
        typeof raw.model_version === "string" ? raw.model_version : "LEGACY_UNSPECIFIED",
      inference_id: `inf-${s.id}`,
      feature_snapshot_id: null,
      generated_at: ts,
    },
    supervisory: {
      decision: nativeSupervisory?.decision ?? "UNKNOWN",
      reason_code: nativeSupervisory?.reason_code ?? "LEGACY_ADAPTER_UNVERIFIED",
      decided_at: nativeSupervisory?.decided_at ?? null,
      checks: Array.isArray(nativeSupervisory?.checks) ? nativeSupervisory.checks : [],
    },
    publication: {
      status: nativePublication?.status ?? "UNKNOWN",
      published_at: nativePublication?.published_at ?? null,
    },
    lifecycle: {
      status: isExpired ? "EXPIRED" : "ACTIVE",
      closed_at: isExpired ? ts : null,
    },
    outcome: {
      status: derivedOutcomeStatus,
      return_pct: nativeOutcome?.return_pct ?? pnl,
      evaluated_at: nativeOutcome?.evaluated_at ?? null,
      methodology_version: nativeOutcome?.methodology_version ?? "LEGACY_UNSPECIFIED",
    },
    trade: {
      entry,
      stop_loss: sl,
      take_profit: tp,
      risk_reward: rr,
    },
  };
}
