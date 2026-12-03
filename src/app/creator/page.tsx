'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Layers,
  ListChecks,
  PlayCircle,
  Plus,
} from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';
import type { CreatorStrategy } from '@/lib/creator/types';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

const PIPELINE_STAGES: { key: string; label: string; match: (s: CreatorStrategy) => boolean }[] = [
  { key: 'draft', label: 'Draft', match: (s) => s.stage === 'draft' },
  {
    key: 'backtest',
    label: 'Backtesting',
    match: (s) => s.stage === 'draft' && s.sharpe > 0,
  },
  { key: 'paper', label: 'Paper Trading', match: (s) => s.stage === 'paper_trading' },
  { key: 'review', label: 'In Review', match: (s) => s.stage === 'verification' },
  { key: 'published', label: 'Published', match: (s) => s.stage === 'published' },
];

export default function CreatorOverviewPage() {
  const { dashboard, strategies, notifications, loading } = useCreatorContext();
  const [backtestCount, setBacktestCount] = useState<number | null>(null);
  const counts = dashboard?.pipeline_counts;

  useEffect(() => {
    creatorApi
      .listBacktests()
      .then((res) => setBacktestCount(res.backtests.length))
      .catch(() => setBacktestCount(0));
  }, []);

  const attentionItems = [
    ...strategies
      .filter((s) => s.stage === 'draft')
      .slice(0, 2)
      .map((s) => ({
        id: `draft-${s.id}`,
        title: `${s.name} is in Draft`,
        desc: 'Run an out-of-sample backtest to advance toward paper trading.',
        href: `/creator/strategies/${s.id}`,
        severity: 'amber' as const,
      })),
    ...strategies
      .filter((s) => s.stage === 'verification')
      .slice(0, 2)
      .map((s) => ({
        id: `ver-${s.id}`,
        title: `${s.name} awaiting IRB verification`,
        desc: 'Track validation gates and review feedback in Verification Pipeline.',
        href: '/creator/verification',
        severity: 'cyan' as const,
      })),
  ];

  const kpis = [
    {
      label: 'Total Strategies',
      value: counts?.total ?? strategies.length,
      icon: Layers,
      href: '/creator/strategies',
    },
    {
      label: 'Backtests Completed',
      value: backtestCount ?? '—',
      icon: Activity,
      href: '/creator/backtesting',
    },
    {
      label: 'In Paper Trading',
      value: counts?.paper_trading ?? strategies.filter((s) => s.stage === 'paper_trading').length,
      icon: PlayCircle,
      href: '/creator/paper-trading',
    },
    {
      label: 'Marketplace Published',
      value: counts?.published ?? strategies.filter((s) => s.stage === 'published').length,
      icon: ListChecks,
      href: '/creator/listings',
    },
  ];

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-001"
        label="Creator Dashboard"
        title={`${getGreeting()}, ${dashboard?.profile.short_name ?? 'Creator'}`}
        subtitle="Your strategy development workspace. Here's what needs your attention today."
        actions={
          <>
            <Link
              href="/creator/strategies"
              className="inline-flex items-center gap-2 rounded-[9px] border border-slate-400/25 bg-[#1E293B] px-3.5 py-2 text-[13px] font-semibold text-slate-100 hover:bg-[#253347] transition"
            >
              <Layers className="h-4 w-4 text-slate-300" />
              View Strategies
            </Link>
            <Link
              href="/creator/strategies/new"
              className="inline-flex items-center gap-2 rounded-[9px] bg-cyan-500 px-3.5 py-2 text-[13px] font-semibold text-[#04141a] shadow-[0_2px_14px_rgba(6,182,212,0.28)] hover:bg-cyan-400 transition"
            >
              <Plus className="h-4 w-4" />
              Create Strategy
            </Link>
          </>
        }
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4 transition hover:border-cyan-500/40 hover:bg-[#253347]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-400">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold tabular-nums text-slate-50">
                {loading ? '—' : stat.value}
              </div>
            </Link>
          );
        })}
      </div>

      {/* 5-Stage Strategy Development Pipeline */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-slate-100">Strategy Development Pipeline</h2>
          <Link
            href="/creator/strategies"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {PIPELINE_STAGES.map((stage) => {
            const list = strategies.filter(stage.match);
            return (
              <div
                key={stage.key}
                className={`rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-3.5 flex flex-col gap-2.5 ${
                  list.length === 0 ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        list.length > 0 ? 'bg-cyan-400 shadow-[0_0_8px_#06B6D4]' : 'bg-slate-600'
                      }`}
                    />
                    {stage.label}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {list.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-400/15 py-5 text-center text-[11.5px] text-slate-500">
                      No strategies at this stage
                    </div>
                  ) : (
                    list.map((s) => (
                      <Link
                        key={s.id}
                        href={`/creator/strategies/${s.id}`}
                        className="block rounded-[9px] border border-slate-400/15 bg-[#0E1626]/70 p-2.5 transition hover:border-cyan-500/40 hover:bg-[#253347]"
                      >
                        <div className="truncate text-xs font-semibold text-slate-100">{s.name}</div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span>{s.current_version}</span>
                          <span className="font-mono text-cyan-400">SR {s.sharpe.toFixed(2)}</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detail Grid: Recent Activity + Attention Required */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Recent Activity */}
        <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-100">Recent Activity</h2>
              <p className="text-xs text-slate-400">Across all strategies</p>
            </div>
            <Link
              href="/creator/notifications"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">No recent studio activity.</div>
          ) : (
            <ul className="divide-y divide-slate-400/10">
              {notifications.slice(0, 5).map((n) => (
                <li key={n.id} className="py-3 flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-400">
                    <Activity className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-slate-100">{n.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{n.detail}</div>
                  </div>
                  {!n.read && (
                    <span className="shrink-0 rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                      New
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Attention Required */}
        <section className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5">
          <div className="mb-4">
            <h2 className="text-[15px] font-semibold text-slate-100">Attention Required</h2>
            <p className="text-xs text-slate-400">
              {attentionItems.length} item{attentionItems.length === 1 ? '' : 's'} you can act on
            </p>
          </div>
          {attentionItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              All strategies are progressing smoothly. No immediate action required.
            </div>
          ) : (
            <div className="space-y-3">
              {attentionItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-start gap-3 rounded-[10px] border border-amber-500/25 bg-amber-500/[0.06] p-3.5 transition hover:border-amber-400/50 hover:bg-amber-500/[0.1]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-slate-100">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                      Take action <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
