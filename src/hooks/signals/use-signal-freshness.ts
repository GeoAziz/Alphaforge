"use client";

import { useMemo } from "react";
import { FreshnessState, SignalRecord, TransportState } from "@/components/signals/signals-types";

const DEFAULT_STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export interface FreshnessResult {
  freshness: FreshnessState;
  latestGeneratedAt: string | null;
  ageMs: number | null;
}

/**
 * Computes data freshness independently from WebSocket transport state
 * by inspecting valid `prediction.generated_at` timestamps.
 */
export function useSignalFreshness(
  records: SignalRecord[],
  transport: TransportState,
  staleThresholdMs: number = DEFAULT_STALE_THRESHOLD_MS
): FreshnessResult {
  return useMemo(() => {
    if (records.length === 0) {
      return { freshness: "UNKNOWN", latestGeneratedAt: null, ageMs: null };
    }

    let latestMs = -Infinity;
    let latestIso: string | null = null;
    const now = Date.now();

    for (const r of records) {
      const ts = r.prediction.generated_at;
      if (!ts) continue;
      const parsed = Date.parse(ts);
      if (Number.isNaN(parsed)) continue;
      // Guard against future timestamps / clock skew (> 60s ahead)
      if (parsed > now + 60_000) continue;
      if (parsed > latestMs) {
        latestMs = parsed;
        latestIso = ts;
      }
    }

    if (latestIso === null || latestMs === -Infinity) {
      return { freshness: "UNKNOWN", latestGeneratedAt: null, ageMs: null };
    }

    const ageMs = Math.max(0, now - latestMs);
    if (transport === "DISCONNECTED" || ageMs > staleThresholdMs) {
      return { freshness: "STALE", latestGeneratedAt: latestIso, ageMs };
    }

    return { freshness: "FRESH", latestGeneratedAt: latestIso, ageMs };
  }, [records, transport, staleThresholdMs]);
}
