"use client";

import { useState } from "react";
import { FlaskConical, ShieldAlert } from "lucide-react";
import { DemoDataNotice } from "@/components/subscriber/demo-data-notice";

export default function SignalEvaluationPage() {
  const [instrument, setInstrument] = useState("");
  const [headline, setHeadline] = useState("");

  return (
    <main className="min-h-full space-y-6 p-4 text-foreground sm:p-6 lg:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Signal evaluation</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Review the planned research-input and result layout. Evaluation is unavailable in this
          non-operational preview.
        </p>
      </header>

      <DemoDataNotice />

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="evaluation-input-title"
          className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        >
          <div>
            <h2 id="evaluation-input-title" className="text-lg font-semibold">
              Research inputs
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Values entered here stay in this page and are not submitted.
            </p>
          </div>

          <label className="block space-y-2 text-sm">
            <span>Instrument</span>
            <input
              value={instrument}
              onChange={(event) => setInstrument(event.target.value)}
              autoComplete="off"
              className="w-full rounded-md border border-input bg-background px-3 py-2"
              placeholder="Enter an instrument"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            {["Price", "RSI", "MACD histogram", "Funding rate"].map((label) => (
              <label key={label} className="block space-y-2 text-sm">
                <span>{label} (optional)</span>
                <input
                  type="number"
                  step="any"
                  disabled
                  aria-label={`${label}, disabled in preview`}
                  className="w-full rounded-md border border-input bg-muted px-3 py-2 text-muted-foreground"
                  placeholder="Unavailable in preview"
                />
              </label>
            ))}
          </div>

          <label className="block space-y-2 text-sm">
            <span>Research notes</span>
            <textarea
              rows={4}
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              className="w-full resize-y rounded-md border border-input bg-background px-3 py-2"
              placeholder="Optional notes for a future evaluation workflow"
            />
          </label>

          <button
            type="button"
            disabled
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground opacity-50"
            aria-describedby="evaluation-disabled-reason"
          >
            <FlaskConical aria-hidden="true" className="h-4 w-4" />
            Evaluate signal
          </button>
          <p id="evaluation-disabled-reason" className="text-xs text-muted-foreground">
            The evaluation service and its authorization, data-provenance, and risk contracts are
            not enabled in this preview.
          </p>
        </section>

        <section
          aria-labelledby="evaluation-result-title"
          className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        >
          <div>
            <h2 id="evaluation-result-title" className="text-lg font-semibold">
              Evaluation result
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              No signal, direction, price, or risk output has been generated.
            </p>
          </div>
          <div
            role="status"
            className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-6 text-center"
          >
            <ShieldAlert aria-hidden="true" className="h-7 w-7 text-muted-foreground" />
            <p className="max-w-sm text-sm text-muted-foreground">
              Results will appear here only after an approved evaluation workflow is available.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
