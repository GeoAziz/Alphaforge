"use client";

import { Activity, Database, Radio, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { FreshnessState, TransportState } from "@/components/signals/signals-types";

interface MarketStatusStripProps {
  transport: TransportState;
  freshness: FreshnessState;
  lastSyncAt: string | null;
  legacyCount: number;
  totalCount: number;
  marketRegime?: string;
}

export function MarketStatusStrip({
  transport,
  freshness,
  lastSyncAt,
  legacyCount,
  totalCount,
  marketRegime = "UNKNOWN",
}: MarketStatusStripProps) {
  const ingestionHealth =
    totalCount === 0
      ? "UNKNOWN"
      : legacyCount === totalCount
      ? "LEGACY_ADAPTED"
      : legacyCount > 0
      ? "PARTIAL_NATIVE"
      : "NATIVE_OK";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* 1. Market Regime (independent) */}
      <div className="px-3.5 py-2.5 rounded-lg bg-[#111C2D] border border-[#334155] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Radio className="w-3.5 h-3.5 text-slate-400" />
          <span>Market Regime</span>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
          {marketRegime}
        </span>
      </div>

      {/* 2. Transport Connectivity */}
      <div className="px-3.5 py-2.5 rounded-lg bg-[#111C2D] border border-[#334155] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          {transport === "CONNECTED" ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span>Transport</span>
        </div>
        <span
          className={cn(
            "text-[11px] font-mono px-2 py-0.5 rounded border",
            transport === "CONNECTED"
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : "bg-amber-500/10 text-amber-400 border-amber-500/30"
          )}
        >
          {transport}
        </span>
      </div>

      {/* 3. Data Freshness (independent of transport) */}
      <div className="px-3.5 py-2.5 rounded-lg bg-[#111C2D] border border-[#334155] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>Data Freshness</span>
        </div>
        <span
          className={cn(
            "text-[11px] font-mono px-2 py-0.5 rounded border",
            freshness === "FRESH"
              ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
              : freshness === "STALE"
              ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
              : "bg-slate-800 text-slate-400 border-slate-700"
          )}
        >
          {freshness}
        </span>
      </div>

      {/* 4. Ingestion Health */}
      <div className="px-3.5 py-2.5 rounded-lg bg-[#111C2D] border border-[#334155] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Database className="w-3.5 h-3.5 text-slate-400" />
          <span>Ingestion</span>
        </div>
        <span
          title={lastSyncAt ? `Last sync: ${lastSyncAt}` : "No sync recorded"}
          className={cn(
            "text-[11px] font-mono px-2 py-0.5 rounded border",
            ingestionHealth === "NATIVE_OK"
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : ingestionHealth === "UNKNOWN"
              ? "bg-slate-800 text-slate-400 border-slate-700"
              : "bg-amber-500/10 text-amber-300 border-amber-500/30"
          )}
        >
          {ingestionHealth}
        </span>
      </div>
    </div>
  );
}
