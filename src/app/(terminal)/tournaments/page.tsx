"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

const TABS = ["Events", "Results"] as const;
type TournamentTab = (typeof TABS)[number];

export default function TournamentsPage() {
  const [activeTab, setActiveTab] = useState<TournamentTab>("Events");

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex items-start gap-3">
        <Trophy aria-hidden="true" className="mt-1 h-6 w-6 text-primary" />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Trading events</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review event eligibility and results when an approved event is available. No competition,
            entry, prize, or participant data is loaded in this preview.
          </p>
        </div>
      </header>

      <nav aria-label="Trading event sections" className="flex gap-2 overflow-x-auto border-b">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm ${
              activeTab === tab
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">{activeTab}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeTab === "Events"
                ? "Event rules, eligibility, and any financial implications are not confirmed."
                : "Results require an approved methodology and privacy-reviewed publication policy."}
            </p>
          </div>
          <button
            type="button"
            disabled
            className="w-fit rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground opacity-50"
          >
            Join event
          </button>
        </div>
        <PreviewUnavailable
          title={activeTab === "Events" ? "No verified events available" : "No verified results available"}
          description="Joining, participant lookup, ranking, prize information, and performance reporting are disabled in this preview."
        />
      </section>
    </main>
  );
}
