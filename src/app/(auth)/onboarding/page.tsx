'use client';

import { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, ShieldCheck } from 'lucide-react';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = [
  'Profile',
  'Exchange',
  'Risk',
  'Notifications',
  'Walkthrough',
  'Participation',
  'Requirements',
];

const notificationCategories = [
  ['account', 'Account'],
  ['security', 'Security'],
  ['platform', 'Platform'],
  ['subscription', 'Subscription'],
  ['financial', 'Financial'],
  ['trading', 'Trading'],
  ['critical', 'Critical incidents'],
] as const;

const exchangeOptions = ['Binance', 'Bybit', 'OKX', 'Kraken'];

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('');
  const [exchange, setExchange] = useState('');
  const [riskPreference, setRiskPreference] = useState('');
  const [participationModel, setParticipationModel] = useState('');
  const [notifications, setNotifications] = useState<Record<string, boolean>>({});

  const continueStep = () => setStep((current) => Math.min(current + 1, steps.length));
  const previousStep = () => setStep((current) => Math.max(current - 1, 1));

  return (
    <main className="min-h-screen w-full bg-background px-4 py-8 text-text-primary sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <header className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary font-black text-primary-foreground">
            AF
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">Account setup</h1>
            <p className="text-sm text-text-secondary">
              A seven-step, local preview. Nothing is submitted or saved.
            </p>
          </div>
          <div className="mx-auto max-w-lg">
            <OnboardingStepper currentStep={step} totalSteps={steps.length} />
          </div>
        </header>

        <section className="space-y-6 rounded-2xl border border-border-subtle bg-surface/70 p-5 shadow-2xl sm:p-8" aria-labelledby="onboarding-step-title">
          <div aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Step {step} of {steps.length}</p>
            <h2 id="onboarding-step-title" className="mt-2 text-2xl font-black uppercase tracking-tight">
              {steps[step - 1]}
            </h2>
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <label htmlFor="display-name" className="text-xs font-bold uppercase text-text-secondary">Display name (draft)</label>
              <input
                id="display-name"
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Enter a display name"
                className="min-h-12 w-full rounded-lg border border-border-subtle bg-elevated/30 px-4 text-sm text-text-primary"
              />
              <p className="text-xs text-text-muted">
                Required profile fields are not defined by the approved identity contract. This entry remains in page memory only.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-text-secondary">Choose an exchange to preview the connection screen. This selection does not connect an account.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {exchangeOptions.map((option) => (
                  <label key={option} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                    exchange === option ? 'border-primary bg-primary/10' : 'border-border-subtle bg-elevated/20'
                  }`}>
                    <input
                      type="radio"
                      name="exchange-preview"
                      value={option}
                      checked={exchange === option}
                      onChange={() => setExchange(option)}
                    />
                    <span className="text-sm font-bold">{option}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-amber-200" role="status">
                Exchange selection and credential connection are separate. No credentials or exchange data are requested.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-text-secondary">Choose a risk preference for this visual preview only.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {['Conservative', 'Balanced', 'Growth'].map((value) => (
                  <label key={value} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                    riskPreference === value ? 'border-primary bg-primary/10' : 'border-border-subtle bg-elevated/20'
                  }`}>
                    <input
                      type="radio"
                      name="risk-preview"
                      value={value}
                      checked={riskPreference === value}
                      onChange={() => setRiskPreference(value)}
                    />
                    <span className="text-sm font-bold">{value}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-text-muted">No risk limits, position sizes, or trading preferences are persisted.</p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <p className="text-sm text-text-secondary">Select notification categories to preview local preferences.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {notificationCategories.map(([id, label]) => (
                  <label key={id} className="flex min-h-12 items-center gap-3 rounded-lg border border-border-subtle bg-elevated/20 p-3">
                    <input
                      type="checkbox"
                      checked={notifications[id] ?? false}
                      onChange={(event) => setNotifications((current) => ({ ...current, [id]: event.target.checked }))}
                    />
                    <span className="text-sm">{label}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-text-muted">Delivery channels, read state, acknowledgement, and retention are not connected.</p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="text-sm text-text-secondary">Tour the main Subscriber work areas.</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {[
                  ['Overview', 'A summary view with source and freshness labels.'],
                  ['Marketplace', 'Browse strategy information and evidence.'],
                  ['Portfolio', 'Review positions and exposure when verified data is available.'],
                  ['Account', 'Manage profile, security, and preferences when connected.'],
                ].map(([title, detail]) => (
                  <li key={title} className="rounded-xl border border-border-subtle bg-elevated/20 p-4">
                    <h3 className="text-sm font-bold">{title}</h3>
                    <p className="mt-1 text-xs text-text-muted">{detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <p className="text-sm text-text-secondary">Select a participation model to preview its information panel. Selection is local only.</p>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ['MODEL_A', 'Exchange account', 'Model A contract, exchange controls, and ownership checks are not implemented.'],
                  ['MODEL_B', 'Managed pool', 'Model B funding, custody, NAV, and redemption contracts are not implemented.'],
                ].map(([value, title, detail]) => (
                  <label key={value} className={`flex cursor-pointer gap-3 rounded-xl border p-5 ${
                    participationModel === value ? 'border-primary bg-primary/10' : 'border-border-subtle bg-elevated/20'
                  }`}>
                    <input
                      type="radio"
                      name="participation-preview"
                      value={value}
                      checked={participationModel === value}
                      onChange={() => setParticipationModel(value)}
                    />
                    <span className="space-y-1">
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="block text-xs text-text-muted">{detail}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-amber-200">Financial and exchange operations remain unavailable.</p>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold">Setup cannot be completed in this preview.</h3>
                  <p className="text-xs leading-relaxed text-amber-100">
                    No versioned consent documents or authoritative completion service are available. No legal consent is requested or recorded here.
                  </p>
                </div>
              </div>
              <ul className="space-y-2 text-sm text-text-secondary">
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> Versioned privacy, risk, and mandate documents — D-14</li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> Authentication, MFA, and session prerequisites — D-13</li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> Financial source and participation eligibility — D-04 and D-10</li>
              </ul>
              <p className="text-xs text-text-muted">
                Draft inputs will be discarded when this page closes. No profile, preference, consent, account, or participation state is saved.
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-5 sm:flex-row">
            {step > 1 && (
              <button
                type="button"
                onClick={previousStep}
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border border-border-subtle px-4 text-xs font-bold uppercase text-text-secondary hover:bg-elevated/30"
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" /> Back
              </button>
            )}
            {step < steps.length ? (
              <button
                type="button"
                onClick={continueStep}
                className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-lg bg-primary px-4 text-xs font-black uppercase text-primary-foreground hover:opacity-90"
              >
                Continue <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" disabled className="min-h-12 flex-[2] rounded-lg bg-slate-700 px-4 text-xs font-black uppercase text-slate-300 disabled:opacity-60">
                Setup completion unavailable
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
