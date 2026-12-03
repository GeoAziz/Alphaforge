"use client";

import { useState } from "react";
import { AlertTriangle, PlugZap, ShieldCheck } from "lucide-react";

const SECTIONS = [
  { id: "providers", label: "Providers" },
  { id: "activity", label: "Activity" },
  { id: "governance", label: "Governance" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const SECTION_COPY: Record<SectionId, { title: string; description: string }> = {
  providers: {
    title: "Connected providers",
    description:
      "Provider availability, credentials, and connection status require an approved exchange and security contract.",
  },
  activity: {
    title: "Signal activity",
    description:
      "Webhook deliveries and ingested signals are not loaded in this preview.",
  },
  governance: {
    title: "Ingestion controls",
    description:
      "Provider approval, validation rules, quarantine, and execution behavior are not enabled here.",
  },
};

export default function ExternalSignalsPage() {
  const [activeSection, setActiveSection] = useState<SectionId>("providers");
  const section = SECTION_COPY[activeSection];

  return (
    <main className="space-y-6 p-4 pb-24 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">External signal providers</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review the planned provider, activity, and governance surfaces. No provider data is
            connected or verified in this preview.
          </p>
        </div>
        <button
          type="button"
          disabled
          aria-describedby="provider-action-reason"
          className="inline-flex w-fit items-center gap-2 rounded-md border border-border px-3 py-2 text-sm opacity-50"
        >
          <PlugZap aria-hidden="true" className="h-4 w-4" />
          Add provider
        </button>
      </header>

      <aside
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
      >
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <div>
          <p className="font-medium">Preview only — provider operations are unavailable</p>
          <p id="provider-action-reason" className="mt-1 text-muted-foreground">
            No credentials, webhook URLs, provider status, or signal records are shown. Connecting,
            editing, simulating, and ingesting are disabled.
          </p>
        </div>
      </aside>

      <nav aria-label="External signal sections" className="flex gap-2 overflow-x-auto border-b">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={activeSection === item.id}
            onClick={() => setActiveSection(item.id)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm ${
              activeSection === item.id
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <section
        aria-labelledby="external-section-title"
        className="rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-muted-foreground" />
          <div className="space-y-2">
            <h2 id="external-section-title" className="text-lg font-semibold">
              {section.title}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">{section.description}</p>
          </div>
        </div>
        <div
          role="status"
          className="mt-6 rounded-lg border border-dashed border-border px-4 py-12 text-center"
        >
          <p className="text-sm font-medium">Not available in preview</p>
          <p className="mt-1 text-xs text-muted-foreground">
            No connection or account state has been checked.
          </p>
        </div>
      </section>
    </main>
  );
}
