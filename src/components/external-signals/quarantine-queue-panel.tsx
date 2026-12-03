'use client';

import { useEffect, useState } from 'react';
import { QuarantineItem } from '@/lib/quarantine-store';
import { SpotlightCard } from '@/components/shared/spotlight-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function QuarantineQueuePanel() {
  const [items, setItems] = useState<QuarantineItem[]>([]);

  useEffect(() => {
    fetch('/api/frontend/external/quarantine')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setItems(data);
      })
      .catch(() => {});
  }, []);

  const handleResolve = async (
    eventId: string,
    decision: 'RESOLVED_APPROVED' | 'RESOLVED_REJECTED'
  ) => {
    try {
      const res = await fetch(`/api/frontend/external/quarantine/${eventId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        const updated = (await res.json()) as QuarantineItem;
        setItems((prev) => prev.map((i) => (i.eventId === eventId ? updated : i)));
      }
    } catch {
      // ignore
    }
  };

  return (
    <SpotlightCard className="p-6 border-border-subtle space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center text-amber">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider">Quarantine &amp; Governance Queue</h2>
            <p className="text-xs text-text-muted">
              Ambiguous identity (`FALLBACK_UNCERTAIN`) and unresolved conflicts (`CONFLICT_UNRESOLVED`).
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-[9px] font-black uppercase">
          {items.filter((i) => i.status === 'QUARANTINED').length} Pending
        </Badge>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.eventId}
            className="p-3.5 rounded-xl bg-elevated/40 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold">{item.eventId}</span>
                <Badge variant="outline" className="text-[8px] font-mono uppercase">{item.assetSymbol}</Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[8px] font-mono uppercase',
                    item.status === 'QUARANTINED'
                      ? 'border-amber/30 text-amber'
                      : item.status === 'RESOLVED_APPROVED'
                        ? 'border-green/30 text-green'
                        : 'border-red/30 text-red'
                  )}
                >
                  {item.reason} · {item.status}
                </Badge>
              </div>
            </div>
            {item.status === 'QUARANTINED' && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleResolve(item.eventId, 'RESOLVED_APPROVED')}
                  className="h-7 px-2.5 text-[9px] font-black uppercase text-green gap-1"
                >
                  <CheckCircle2 size={12} /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleResolve(item.eventId, 'RESOLVED_REJECTED')}
                  className="h-7 px-2.5 text-[9px] font-black uppercase text-red gap-1"
                >
                  <XCircle size={12} /> Reject
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </SpotlightCard>
  );
}
