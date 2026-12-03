'use client';

import { ShieldCheck, ShieldAlert, AlertTriangle, HelpCircle, Lock } from 'lucide-react';
import {
  CustodyModel,
  DataFreshness,
  PositionProtectionState,
  PlatformRestriction,
} from '@/lib/subscriber/types';
import { cn } from '@/lib/utils';

export function ParticipationModelBadge({ model }: { model: CustodyModel }) {
  const isModelA = model === 'MODEL_A';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
        isModelA
          ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
          : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
      )}
    >
      <Lock className="w-3 h-3" />
      {isModelA ? 'Model A · Exchange-Owned' : 'Model B · Managed Pool'}
    </span>
  );
}

export function ProtectionBadge({ state }: { state: PositionProtectionState }) {
  const config: Record<
    PositionProtectionState,
    { label: string; cls: string; icon: typeof ShieldCheck }
  > = {
    PROTECTION_CONFIRMED: {
      label: 'Protection Confirmed',
      cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      icon: ShieldCheck,
    },
    PROTECTION_DEGRADED: {
      label: 'Protection Degraded',
      cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      icon: AlertTriangle,
    },
    PROTECTION_UNKNOWN: {
      label: 'Protection Unknown',
      cls: 'bg-red-500/10 text-red-400 border-red-500/30',
      icon: HelpCircle,
    },
    PROTECTION_UNAVAILABLE: {
      label: 'Protection Unavailable',
      cls: 'bg-red-500/15 text-red-400 border-red-500/40',
      icon: ShieldAlert,
    },
  };

  const { label, cls, icon: Icon } = config[state];
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase border', cls)}>
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

export function RestrictionBadge({ restriction }: { restriction: PlatformRestriction }) {
  if (restriction === 'NONE') return null;
  const isCritical = restriction === 'SUSPENDED';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase border',
        isCritical
          ? 'bg-red-500/15 text-red-400 border-red-500/40'
          : 'bg-amber-500/15 text-amber-400 border-amber-500/40'
      )}
    >
      {restriction.replace(/_/g, ' ')}
    </span>
  );
}

export function DataFreshnessIndicator({
  freshness,
  timestamp,
}: {
  freshness: DataFreshness;
  timestamp: string;
}) {
  const isCurrent = freshness === 'CURRENT';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[11px] font-medium tabular-nums',
        isCurrent ? 'text-slate-400' : 'text-amber-400'
      )}
      title={`Last updated: ${timestamp}`}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full',
          isCurrent ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
        )}
      />
      {freshness} · {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
    </span>
  );
}
