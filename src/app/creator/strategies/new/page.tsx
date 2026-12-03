'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

const STEPS = [
  'Strategy Identity',
  'Strategy Hypothesis',
  'Strategy Type',
  'Initial Configuration',
  'Review & Create',
];

export default function CreateStrategyPage() {
  const router = useRouter();
  const { refresh } = useCreatorContext();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [type, setType] = useState('Cross-Sectional Momentum');
  const [assetClass, setAssetClass] = useState('US Equities');
  const [rebalance, setRebalance] = useState('Weekly');
  const [targetSharpe, setTargetSharpe] = useState('1.50');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slug = name.trim().toLowerCase().replace(/\s+/g, '-') || 'strategy-slug';

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await creatorApi.createStrategy({
        name,
        type,
        asset_class: assetClass,
        hypothesis,
      });
      await refresh();
      router.push(`/creator/strategies/${res.strategy.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create strategy');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <ScreenHeader
        code="CR-004"
        label="Create Strategy"
        title="Create Strategy"
        subtitle="A guided 5-step workflow to start a new strategy in the Studio."
      />

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => idx <= step && setStep(idx)}
            className={`rounded-lg border px-2 py-2 text-left text-[11px] font-semibold transition ${
              idx === step
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                : idx < step
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-800 bg-slate-900/60 text-slate-500'
            }`}
          >
            <div className="text-[10px] opacity-75">Step {idx + 1}</div>
            <div className="truncate">{label}</div>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-6 space-y-5">
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-100">1. Strategy Identity</h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Strategy Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Regime-Aware Momentum"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">Slug preview: /strategies/{slug}</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-100">2. Strategy Hypothesis</h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Market Inefficiency & Signal Drivers
              </label>
              <textarea
                rows={4}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="Describe the market inefficiency, signal drivers, and expected regime behavior..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-100">3. Strategy Type & Asset Class</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Strategy Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  <option>Cross-Sectional Momentum</option>
                  <option>Statistical Arbitrage</option>
                  <option>Volatility Carry</option>
                  <option>Trend Following</option>
                  <option>Event Driven</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Asset Class
                </label>
                <select
                  value={assetClass}
                  onChange={(e) => setAssetClass(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  <option>US Equities</option>
                  <option>G10 FX</option>
                  <option>Index Options</option>
                  <option>Crypto Perpetuals</option>
                  <option>Rates & Futures</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-100">4. Initial Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Rebalance Frequency
                </label>
                <select
                  value={rebalance}
                  onChange={(e) => setRebalance(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  <option>Intraday</option>
                  <option>Daily</option>
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Target Sharpe
                </label>
                <input
                  value={targetSharpe}
                  onChange={(e) => setTargetSharpe(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 text-sm">
            <h2 className="text-base font-semibold text-slate-100">5. Review & Create</h2>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2 text-xs">
              <div><span className="text-slate-400">Name:</span> <span className="text-slate-100 font-semibold">{name || '—'}</span></div>
              <div><span className="text-slate-400">Type:</span> <span className="text-slate-100">{type} ({assetClass})</span></div>
              <div><span className="text-slate-400">Config:</span> <span className="text-slate-100">{rebalance} rebalance · Target Sharpe {targetSharpe}</span></div>
              <div><span className="text-slate-400">Hypothesis:</span> <span className="text-slate-300">{hypothesis || '—'}</span></div>
            </div>
          </div>
        )}

        <div className="flex justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => (step === 0 ? router.back() : setStep((s) => s - 1))}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              disabled={(step === 0 && name.trim().length < 2) || (step === 1 && hypothesis.trim().length < 5)}
              onClick={() => setStep((s) => s + 1)}
              className="rounded-lg bg-cyan-500 px-5 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="rounded-lg bg-cyan-500 px-5 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Strategy'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
