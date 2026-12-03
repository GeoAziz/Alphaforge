"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";
import { cn } from "@/lib/utils";

type Timeframe = "all" | "1y" | "6m" | "3m" | "1m";
type PerformanceTab = "equity" | "returns" | "assets" | "drawdown";

interface PerformanceAnalyticsProps {
  userId: string;
  timeframe?: Timeframe;
  className?: string;
}

const TIMEFRAMES: { label: string; value: Timeframe }[] = [
  { label: "All time", value: "all" },
  { label: "1 year", value: "1y" },
  { label: "6 months", value: "6m" },
  { label: "3 months", value: "3m" },
  { label: "1 month", value: "1m" },
];

const TABS: { label: string; value: PerformanceTab }[] = [
  { label: "Equity curve", value: "equity" },
  { label: "Returns", value: "returns" },
  { label: "By asset", value: "assets" },
  { label: "Drawdown", value: "drawdown" },
];

export function PerformanceAnalytics({
  timeframe = "all",
  className = "",
}: PerformanceAnalyticsProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>(timeframe);
  const [activeTab, setActiveTab] = useState<PerformanceTab>("equity");

  return (
    <section className={cn("space-y-6", className)}>
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <TrendingUp aria-hidden="true" className="h-5 w-5" />
          Performance analytics
        </h2>
        <div className="flex flex-wrap gap-2" aria-label="Performance period">
          {TIMEFRAMES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={selectedTimeframe === option.value}
              onClick={() => setSelectedTimeframe(option.value)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm",
                selectedTimeframe === option.value
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {["Net return", "Annualized return", "Risk-adjusted return", "Drawdown"].map((metric) => (
          <div key={metric} className="space-y-2 rounded-lg border bg-card p-4">
            <h3 className="text-sm font-medium">{metric}</h3>
            <p className="text-sm text-muted-foreground">Unavailable in preview</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card">
        <nav aria-label="Performance chart views" className="flex gap-2 overflow-x-auto border-b p-2">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={activeTab === tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "shrink-0 rounded-md px-3 py-2 text-sm",
                activeTab === tab.value
                  ? "bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-4 sm:p-6">
          <PreviewUnavailable
            title={`${TABS.find((tab) => tab.value === activeTab)?.label} unavailable`}
            description="No performance chart is shown because valuation sources and reporting definitions have not been verified."
          />
        </div>
      </div>
    </section>
  );
}
