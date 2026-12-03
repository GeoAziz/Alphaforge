"use client";

import { Activity, DollarSign, Target, TrendingUp, Zap } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

interface BeginnerDashboardProps {
  userId: string;
  isLoading?: boolean;
}

const METRICS = [
  { label: "Portfolio value", icon: DollarSign },
  { label: "Personal return", icon: TrendingUp },
  { label: "Risk summary", icon: Target },
  { label: "Active signals", icon: Zap },
] as const;

export function BeginnerDashboard({ isLoading = false }: BeginnerDashboardProps) {
  if (isLoading) {
    return (
      <div role="status" aria-label="Loading subscriber overview" className="space-y-6">
        <div className="h-28 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {METRICS.map(({ label }) => (
            <div
              key={label}
              className="h-24 animate-pulse rounded-lg border bg-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Subscriber overview</h1>
        <p className="text-sm text-muted-foreground">
          Account, performance, and signal information will appear when verified data sources are
          available.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {METRICS.map(({ label, icon: Icon }) => (
          <section key={label} className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
              {label}
            </div>
            <p className="text-sm text-muted-foreground">Unavailable in preview</p>
          </section>
        ))}
      </div>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Activity aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          Top trading signals
        </h2>
        <PreviewUnavailable
          title="Signal feed unavailable"
          description="No signal, confidence, entry, or performance values are loaded."
        />
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Recent activity</h2>
        <PreviewUnavailable
          title="Activity unavailable"
          description="No account or trading activity has been requested."
        />
      </section>

      <button
        type="button"
        disabled
        className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground opacity-50"
      >
        Launch Paper Trading — unavailable in preview
      </button>
    </div>
  );
}
