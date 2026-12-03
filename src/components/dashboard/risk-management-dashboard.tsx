import { AlertTriangle, Shield } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";
import { cn } from "@/lib/utils";

interface RiskManagementDashboardProps {
  userId: string;
  className?: string;
}

const RISK_AREAS = [
  "Portfolio risk score",
  "Sharpe ratio",
  "Max drawdown",
  "Value at risk",
  "Daily loss limit",
  "Position exposure",
] as const;

export function RiskManagementDashboard({ className = "" }: RiskManagementDashboardProps) {
  return (
    <section className={cn("space-y-6", className)}>
      <header className="flex items-start gap-3">
        <Shield aria-hidden="true" className="mt-1 h-5 w-5 text-muted-foreground" />
        <div>
          <h2 className="text-xl font-semibold">Risk overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Risk indicators require reconciled portfolio and position data.
          </p>
        </div>
      </header>

      <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p className="text-sm text-muted-foreground">
          No risk status has been evaluated. Do not treat this preview as a safety or trading control.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RISK_AREAS.map((area) => (
          <div key={area} className="space-y-2 rounded-lg border bg-card p-4">
            <h3 className="text-sm font-medium">{area}</h3>
            <p className="text-sm text-muted-foreground">Unavailable in preview</p>
          </div>
        ))}
      </div>

      <PreviewUnavailable
        title="Position-risk breakdown unavailable"
        description="No positions, account balances, limits, alerts, or risk calculations have been loaded."
      />

      <button
        type="button"
        disabled
        className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground opacity-50"
      >
        Risk settings unavailable in preview
      </button>
    </section>
  );
}
