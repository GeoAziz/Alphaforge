'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, ArrowRight } from 'lucide-react';
import { ScreenHeader } from './screen-header';

interface FinanceGatedViewProps {
  code: string;
  title: string;
  description: string;
  activeTab: 'earnings' | 'ledger' | 'payouts' | 'statements';
}

const FINANCE_TABS = [
  { id: 'earnings', label: 'Earnings Overview', href: '/creator/finance' },
  { id: 'ledger', label: 'Revenue Ledger', href: '/creator/finance/ledger' },
  { id: 'payouts', label: 'Payouts', href: '/creator/finance/payouts' },
  { id: 'statements', label: 'Statements & Tax', href: '/creator/finance/statements' },
] as const;

export function FinanceGatedView({
  code,
  title,
  description,
  activeTab,
}: FinanceGatedViewProps) {
  return (
    <div className="space-y-6">
      <ScreenHeader
        code={code}
        label={title}
        status="amber"
        title={title}
        subtitle={description}
      />

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-400/15">
        {FINANCE_TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition ${
                active
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Policy Pending Gate Banner */}
      <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/[0.06] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Lock className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100">
              Commercial Model Policy Pending
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              {description} Creator revenue-share settlement, payout rails, and jurisdiction-aware
              tax reporting unlock automatically once the commercial policy is ratified.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
          <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
            <div className="text-[11px] text-slate-400">Accrued Gross Revenue</div>
            <div className="mt-1 text-lg font-bold text-slate-400">Gated</div>
          </div>
          <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
            <div className="text-[11px] text-slate-400">Next Payout Window</div>
            <div className="mt-1 text-lg font-bold text-slate-400">Policy Pending</div>
          </div>
          <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5">
            <div className="text-[11px] text-slate-400">Tax Profile Status</div>
            <div className="mt-1 text-lg font-bold text-amber-400">Ready on Activation</div>
          </div>
        </div>

        <div className="pt-2">
          <Link
            href="/creator/listings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            View active marketplace listings <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
