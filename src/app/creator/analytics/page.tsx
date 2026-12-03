'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorAnalyticsPage() {
  const { strategies } = useCreatorContext();
  const [selectedId, setSelectedId] = useState('');

  const active = strategies.find((s) => s.id === selectedId) ?? strategies[0];

  const equityCurve = useMemo(() => {
    const baseCagr = active?.cagr || 15;
    return Array.from({ length: 12 }, (_, i) => {
      const month = `M${i + 1}`;
      const nav = Number((100 * Math.pow(1 + baseCagr / 100 / 12, i + 1)).toFixed(2));
      return { month, nav };
    });
  }, [active]);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-015"
        label="Performance Analytics"
        title="Performance Analytics"
        subtitle="Risk-adjusted return metrics, equity curve, and win-rate consistency across your strategies."
        actions={
          strategies.length > 0 && (
            <select
              value={active?.id ?? ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
            >
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )
        }
      />

      {active && (
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <h2 className="text-sm font-semibold text-slate-200 mb-4">
            Simulated Equity Curve — {active.name} ({active.current_version})
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="nav"
                  stroke="#22D3EE"
                  fill="#22D3EE"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {strategies.map((s) => (
          <div key={s.id} className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-3">
            <div>
              <div className="font-semibold text-slate-100">{s.name}</div>
              <div className="text-xs text-slate-400">{s.current_version} · {s.asset_class}</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800">
              <div>
                <span className="text-slate-500 block">Sharpe Ratio</span>
                <span className="text-base font-bold text-cyan-300">{s.sharpe.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">CAGR</span>
                <span className="text-base font-bold text-emerald-400">{s.cagr.toFixed(1)}%</span>
              </div>
              <div>
                <span className="text-slate-500 block">Max Drawdown</span>
                <span className="text-base font-bold text-rose-400">{s.max_drawdown.toFixed(1)}%</span>
              </div>
              <div>
                <span className="text-slate-500 block">Win Rate</span>
                <span className="text-base font-bold text-slate-200">{s.win_rate.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
