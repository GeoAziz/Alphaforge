"use client";

import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";

const TABS = ["Learning library", "My progress"] as const;
type AcademyTab = (typeof TABS)[number];

export default function AcademyPage() {
  const [activeTab, setActiveTab] = useState<AcademyTab>("Learning library");

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex items-start gap-3">
        <GraduationCap aria-hidden="true" className="mt-1 h-6 w-6 text-primary" />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Learning</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Browse educational content and track personal progress. Neither the catalog nor account
            progress is loaded in this preview.
          </p>
        </div>
      </header>

      <nav aria-label="Learning sections" className="flex gap-2 overflow-x-auto border-b">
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
              {activeTab === "Learning library"
                ? "Content and publishing status are not verified in this preview."
                : "Completion history is private account data and is not loaded here."}
            </p>
          </div>
          <button
            type="button"
            disabled
            className="w-fit rounded-md border border-border px-3 py-2 text-sm opacity-50"
          >
            Mark as complete
          </button>
        </div>
        <PreviewUnavailable
          title={activeTab === "Learning library" ? "Catalog unavailable" : "Progress unavailable"}
          description="No course content, completion status, or progress updates have been requested or saved."
        />
      </section>
    </main>
  );
}
