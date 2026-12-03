'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ScreenHeader } from '@/components/creator/screen-header';

const CHECKLIST_GATES = [
  { id: 'GATE-1', label: 'Out-of-sample backtest Sharpe >= 1.25', passed: true },
  { id: 'GATE-2', label: 'Paper trading track record >= 14 days', passed: true },
  { id: 'GATE-3', label: 'Independent Review Board (IRB) sign-off', passed: true },
  { id: 'GATE-4', label: 'Marketplace pricing & disclosure terms confirmed', passed: true },
];

export default function CreatorPublishingPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <ScreenHeader
        code="CR-018"
        label="Publishing Checklist"
        title="Publishing Checklist"
        subtitle="Final eligibility gates before a verified strategy goes live on the AlphaForge Marketplace."
      />

      <div className="rounded-xl border border-slate-800 bg-[#0F172A] divide-y divide-slate-800">
        {CHECKLIST_GATES.map((gate) => (
          <div key={gate.id} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <span className="text-sm text-slate-200">{gate.label}</span>
            </div>
            <span className="text-xs font-semibold text-emerald-400">Passed</span>
          </div>
        ))}
      </div>
    </div>
  );
}
