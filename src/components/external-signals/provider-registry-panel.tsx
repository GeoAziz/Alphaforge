'use client';

import { PROVIDER_REGISTRY } from '@/lib/provider-registry';
import { SpotlightCard } from '@/components/shared/spotlight-card';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ProviderRegistryPanel() {
  return (
    <SpotlightCard className="p-6 border-border-subtle space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider">Provider Registry &amp; Licensing Gate</h2>
            <p className="text-xs text-text-muted">
              Non-compensable per-use-case rights enforcement (Gate 002 baseline).
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-[9px] font-black uppercase border-amber/30 text-amber">
          Research / Shadow Mode
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {PROVIDER_REGISTRY.map((p) => (
          <div key={p.providerId} className="p-3.5 rounded-xl bg-elevated/40 border border-border-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase">{p.name}</span>
              <Badge variant="outline" className="text-[8px] font-mono uppercase">{p.priority}</Badge>
            </div>
            <div className="text-[10px] text-text-muted">{p.category}</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge
                variant="outline"
                className={cn(
                  'text-[8px] font-mono uppercase',
                  p.rights.access === 'PERMITTED' ? 'border-green/30 text-green' : 'border-red/30 text-red'
                )}
              >
                Access: {p.rights.access}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  'text-[8px] font-mono uppercase',
                  p.rights.derivedSignalPublication === 'PERMITTED' ? 'border-green/30 text-green' : 'border-amber/30 text-amber'
                )}
              >
                Derived: {p.rights.derivedSignalPublication}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </SpotlightCard>
  );
}
