import { FlaskConical } from "lucide-react";
import { DemoDataNotice } from "@/components/subscriber/demo-data-notice";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

export default function BacktestingPage() {
  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Backtesting</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Configure a historical strategy review and inspect its results. No strategy, price history,
          or performance data is loaded in this preview.
        </p>
      </header>

      <DemoDataNotice />

      <div className="grid gap-6 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
        <section aria-labelledby="backtest-config-title" className="space-y-5 rounded-xl border bg-card p-5">
          <div>
            <h2 id="backtest-config-title" className="font-semibold">Backtest configuration</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Controls are shown for layout review and are not connected to a simulation service.
            </p>
          </div>
          <label className="block space-y-2 text-sm">
            <span>Strategy</span>
            <select disabled className="w-full rounded-md border bg-muted px-3 py-2 text-muted-foreground">
              <option>Strategy list unavailable</option>
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm">
              <span>Market</span>
              <select disabled className="w-full rounded-md border bg-muted px-3 py-2 text-muted-foreground">
                <option>Unavailable</option>
              </select>
            </label>
            <label className="block space-y-2 text-sm">
              <span>Interval</span>
              <select disabled className="w-full rounded-md border bg-muted px-3 py-2 text-muted-foreground">
                <option>Unavailable</option>
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm">
              <span>Start date</span>
              <input type="date" disabled className="w-full rounded-md border bg-muted px-3 py-2" />
            </label>
            <label className="block space-y-2 text-sm">
              <span>End date</span>
              <input type="date" disabled className="w-full rounded-md border bg-muted px-3 py-2" />
            </label>
          </div>
          <button
            type="button"
            disabled
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground opacity-50"
          >
            <FlaskConical aria-hidden="true" className="h-4 w-4" />
            Run backtest
          </button>
          <p className="text-xs text-muted-foreground">
            Historical-data provenance, fees, slippage, and performance methodology must be
            confirmed before results can be presented.
          </p>
        </section>

        <section aria-labelledby="backtest-results-title" className="space-y-5 rounded-xl border bg-card p-5">
          <div>
            <h2 id="backtest-results-title" className="font-semibold">Results</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Metrics and equity curves require verified inputs and an approved calculation method.
            </p>
          </div>
          <PreviewUnavailable
            title="No backtest results"
            description="Run controls are disabled and no results have been generated or loaded."
          />
        </section>
      </div>
    </main>
  );
}
