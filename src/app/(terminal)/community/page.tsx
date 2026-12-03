"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

const TABS = ["Leaderboard", "Profiles", "Discover"] as const;
type CommunityTab = (typeof TABS)[number];

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<CommunityTab>("Leaderboard");

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Community</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Explore the planned community workspace. Member profiles and trading-performance
          information are not loaded in this preview.
        </p>
      </header>

      <nav aria-label="Community sections" className="flex gap-2 overflow-x-auto border-b">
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
          <div className="flex items-center gap-3">
            <Users aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="font-semibold">{activeTab}</h2>
              <p className="text-sm text-muted-foreground">
                {activeTab === "Leaderboard"
                  ? "Rankings require an approved, privacy-reviewed reporting methodology."
                  : activeTab === "Profiles"
                    ? "Profile information is not available in this preview."
                    : "Discovery and social connections are not enabled in this preview."}
              </p>
            </div>
          </div>
          {activeTab === "Leaderboard" && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Rank by
              <select
                disabled
                aria-label="Leaderboard metric, unavailable in preview"
                className="rounded-md border bg-muted px-3 py-2"
              >
                <option>Metric unavailable</option>
              </select>
            </label>
          )}
        </div>

        <PreviewUnavailable
          title="Community data unavailable"
          description="No member names, profiles, rankings, performance metrics, or private account data have been requested."
        />
      </section>
    </main>
  );
}
