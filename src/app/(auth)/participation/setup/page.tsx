'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';

type ParticipationModel = 'MODEL_A' | 'MODEL_B';

const models: Array<{
  id: ParticipationModel;
  title: string;
  summary: string;
}> = [
  {
    id: 'MODEL_A',
    title: 'Exchange account model',
    summary: 'Exchange permissions, ownership, custody, and protection behavior require approved contracts.',
  },
  {
    id: 'MODEL_B',
    title: 'Managed pool model',
    summary: 'Pool custody, units, NAV, funding, and redemption behavior require approved contracts.',
  },
];

export default function ParticipationSetupPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<ParticipationModel | null>(null);

  const continueToPreview = () => {
    if (!selected) return;
    router.push(selected === 'MODEL_A' ? '/account/exchanges' : '/capital');
  };

  return (
    <main className="min-h-screen bg-[#0B1220] px-4 py-8 text-slate-200 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="space-y-2 text-center">
          <h1 className="text-3xl font-black uppercase text-slate-100">Participation setup</h1>
          <p className="text-sm text-slate-400">
            Compare the proposed models. This selection is local to this page and is not saved.
          </p>
        </header>

        <DemoDataNotice />

        <section className="grid gap-4 md:grid-cols-2" aria-label="Participation model previews">
          {models.map((model) => (
            <label
              key={model.id}
              className={`flex min-h-44 cursor-pointer gap-3 rounded-xl border bg-[#111C2E] p-6 ${
                selected === model.id ? 'border-cyan-400 ring-1 ring-cyan-400' : 'border-slate-800'
              }`}
            >
              <input
                type="radio"
                name="participation-model"
                value={model.id}
                checked={selected === model.id}
                onChange={() => setSelected(model.id)}
              />
              <span className="space-y-3">
                <span className="block text-sm font-bold uppercase text-slate-100">{model.title}</span>
                <span className="block text-sm leading-relaxed text-slate-300">{model.summary}</span>
              </span>
            </label>
          ))}
        </section>

        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100" role="status">
          Continuing opens a preview page only. It does not enroll an account, connect an exchange, move capital, or grant authorization.
        </p>

        <button
          type="button"
          disabled={!selected}
          onClick={continueToPreview}
          className="min-h-12 w-full rounded-lg bg-cyan-500 px-4 text-xs font-black uppercase text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue to preview
        </button>
      </div>
    </main>
  );
}
