'use client';

import React from 'react';
import { useCreatorContext } from './creator-context';

interface ScreenHeaderProps {
  code: string;
  label: string;
  title: string;
  subtitle?: string;
  status?: 'cyan' | 'amber' | 'green' | 'red';
  actions?: React.ReactNode;
}

const STATUS_CLASSES: Record<NonNullable<ScreenHeaderProps['status']>, { pill: string; dot: string }> = {
  cyan: {
    pill: 'border-cyan-500/30 bg-cyan-500/12 text-cyan-400',
    dot: 'bg-cyan-400 shadow-[0_0_6px_#06B6D4]',
  },
  amber: {
    pill: 'border-amber-500/30 bg-amber-500/12 text-amber-400',
    dot: 'bg-amber-400',
  },
  green: {
    pill: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-400',
    dot: 'bg-emerald-400',
  },
  red: {
    pill: 'border-rose-500/30 bg-rose-500/12 text-rose-400',
    dot: 'bg-rose-400',
  },
};

export function ScreenHeader({
  code,
  label,
  title,
  subtitle,
  status = 'cyan',
  actions,
}: ScreenHeaderProps) {
  const { screenCodes } = useCreatorContext();
  const st = STATUS_CLASSES[status];

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        {screenCodes && (
          <div
            className={`mb-2 inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${st.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
            {code} · {label}
          </div>
        )}
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-slate-50">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
