"use client";

import { Cpu } from "lucide-react";
import { AgentTelemetry } from "@/hooks/signals/use-signals-stream";

const SPECIALIST_AGENTS = [
  { role: "Quant", responsibility: "Statistical & factor signal generation" },
  { role: "Macro", responsibility: "Cross-asset & regime context" },
  { role: "Adversarial", responsibility: "Counter-thesis & failure-mode checks" },
  { role: "Risk", responsibility: "Exposure, sizing & drawdown limits" },
  { role: "Research", responsibility: "Evidence synthesis & provenance" },
];

interface AgentOperationsCardProps {
  agents?: AgentTelemetry[];
}

export function AgentOperationsCard({ agents = [] }: AgentOperationsCardProps) {
  const byRole = new Map(agents.map((a) => [a.role, a.state]));
  const telemetryStatus = agents.length > 0 ? "LIVE" : "UNKNOWN";

  return (
    <section className="rounded-lg bg-[#111C2D] border border-[#243349] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          Specialist Agent Operations
        </h2>
        <span className="text-[11px] font-mono text-slate-500">Telemetry: {telemetryStatus}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {SPECIALIST_AGENTS.map((agent) => {
          const state = byRole.get(agent.role) ?? "UNKNOWN";
          return (
            <div
              key={agent.role}
              className="p-2.5 rounded-md bg-[#0D1624] border border-[#243349] space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">{agent.role}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {state}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{agent.responsibility}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
