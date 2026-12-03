"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Signal } from "@/lib/types";
import { useWebSocket } from "@/hooks/use-websocket";
import {
  SignalRecord,
  TransportState,
  adaptLegacySignal,
} from "@/components/signals/signals-types";

export interface AgentTelemetry {
  role: string;
  state: string;
  last_run?: string | null;
}

export interface SignalsStreamState {
  records: SignalRecord[];
  isLoading: boolean;
  error: string | null;
  transport: TransportState;
  lastSyncAt: string | null;
  marketRegime: string;
  agents: AgentTelemetry[];
  retry: () => void;
}

/**
 * Manages REST initial load + WebSocket incremental merge-by-signal_id
 * without clobbering existing valid records on partial or empty frames.
 */
export function useSignalsStream(userId: string, enabled = true): SignalsStreamState {
  const { data: liveSignals, isConnected } = useWebSocket("/ws/signals", { enabled });
  const [records, setRecords] = useState<SignalRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [marketRegime, setMarketRegime] = useState<string>("UNKNOWN");
  const [agents, setAgents] = useState<AgentTelemetry[]>([]);

  const fetchInitial = useCallback(() => {
    if (!enabled) {
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    api.signals
      .getLiveSignals(userId)
      .then((data: Signal[]) => {
        setRecords(data.map(adaptLegacySignal));
        setLastSyncAt(new Date().toISOString());
        setIsLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message || "Failed to load signals");
        setIsLoading(false);
      });

    fetch("/api/frontend/signals/telemetry")
      .then((res) => (res.ok ? res.json() : null))
      .then((telemetry) => {
        if (!telemetry) return;
        if (typeof telemetry.market_regime === "string") {
          setMarketRegime(telemetry.market_regime);
        }
        if (Array.isArray(telemetry.agents)) {
          setAgents(telemetry.agents);
        }
      })
      .catch(() => {
        // Keep UNKNOWN if telemetry endpoint is unreachable
      });
  }, [enabled, userId]);

  useEffect(() => {
    fetchInitial();
  }, [fetchInitial]);

  useEffect(() => {
    if (!liveSignals || !Array.isArray(liveSignals) || liveSignals.length === 0) {
      return;
    }

    const incoming = (liveSignals as Signal[]).map(adaptLegacySignal);
    setRecords((prev) => {
      const byId = new Map<string, SignalRecord>();
      for (const item of prev) {
        byId.set(item.signal_id, item);
      }
      for (const item of incoming) {
        const existing = byId.get(item.signal_id);
        // Native records take precedence over legacy-adapted records
        if (existing && existing.provenance === "NATIVE" && item.provenance === "LEGACY_ADAPTED") {
          continue;
        }
        byId.set(item.signal_id, item);
      }
      return Array.from(byId.values());
    });
    setLastSyncAt(new Date().toISOString());
  }, [liveSignals]);

  const transport: TransportState = enabled
    ? isConnected
      ? "CONNECTED"
      : "RECONNECTING"
    : "DISCONNECTED";

  return {
    records,
    isLoading,
    error,
    transport,
    lastSyncAt,
    marketRegime,
    agents,
    retry: fetchInitial,
  };
}
