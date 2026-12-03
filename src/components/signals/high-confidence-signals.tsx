"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";
import { cn } from "@/lib/utils";

type SignalSort = "confidence" | "risk-reward" | "recent";

interface HighConfidenceSignalsProps {
  limit?: number;
  className?: string;
}

const SORT_OPTIONS: { label: string; value: SignalSort }[] = [
  { label: "Highest confidence", value: "confidence" },
  { label: "Best risk/reward", value: "risk-reward" },
  { label: "Most recent", value: "recent" },
];

export function HighConfidenceSignals({ className = "" }: HighConfidenceSignalsProps) {
  const [sortBy, setSortBy] = useState<SignalSort>("confidence");

  return (
    <section className={cn("space-y-4", className)}>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Zap aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
          Top trading signals
        </h2>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Sort by
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SignalSort)}
            className="rounded-md border bg-background px-3 py-2 text-foreground"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </header>
      <PreviewUnavailable
        title="Signal data unavailable"
        description="No confidence scores, entry levels, targets, stops, or trade actions are available in this preview."
      />
    </section>
  );
}
