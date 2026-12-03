import {
  Activity,
  Brain,
  CircleDollarSign,
  Gauge,
  Network,
  RefreshCw,
  TrendingUp,
  Waves,
} from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

const PANELS = [
  {
    title: "Asset prices",
    description: "Market ticker values and source timestamps.",
    icon: CircleDollarSign,
  },
  {
    title: "Trend indicators",
    description: "Trend signals and their underlying methodology.",
    icon: TrendingUp,
  },
  {
    title: "Market sentiment",
    description: "Sentiment readings, source coverage, and freshness.",
    icon: Gauge,
  },
  {
    title: "Funding and open interest",
    description: "Funding rates and open-interest observations.",
    icon: Waves,
  },
  {
    title: "On-chain activity",
    description: "Chain-level measures and their source provenance.",
    icon: Network,
  },
  {
    title: "Market data quality",
    description: "Feed completeness, staleness, and quality warnings.",
    icon: Activity,
  },
] as const;

export default function MarketIntelligencePage() {
  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Market intelligence</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Market context, feed provenance, and freshness indicators. No market feed or generated
            analysis is loaded in this non-operational preview.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm opacity-50"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            Refresh feeds
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground opacity-50"
          >
            <Brain aria-hidden="true" className="h-4 w-4" />
            Generate insights
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Data freshness: not checked</p>
          <p className="text-xs text-muted-foreground">
            Source timestamps and market conditions are unavailable in preview.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Asset
          <select
            disabled
            aria-label="Asset filter, unavailable in preview"
            className="rounded-md border bg-muted px-3 py-2"
          >
            <option>Asset list unavailable</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PANELS.map(({ title, description, icon: Icon }) => (
          <section key={title} className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              </div>
            </div>
            <PreviewUnavailable
              title="Feed unavailable in preview"
              description="No value, source, timestamp, or status has been inferred."
            />
          </section>
        ))}
      </div>
    </main>
  );
}
