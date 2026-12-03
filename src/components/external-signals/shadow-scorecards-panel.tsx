'use client';

import { useEffect, useState } from 'react';
import { ProviderScorecard, ShadowObservation } from '@/lib/shadow-connectors';
import { SpotlightCard } from '@/components/shared/spotlight-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, RefreshCw } from 'lucide-react';

export function ShadowScorecardsPanel() {
  const [observations, setObservations] = useState<ShadowObservation[]>([]);
  const [scorecards, setScorecards] = useState<ProviderScorecard[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadTelemetry = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/frontend/external/shadow-telemetry');
      if (res.ok) {
        const data = (await res.json()) as {
          observations: ShadowObservation[];
          scorecards: ProviderScorecard[];
        };
        setObservations(data.observations || []);
        setScorecards(data.scorecards || []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTelemetry();
  }, []);

  return (
    <SpotlightCard className="p-6 border-border-subtle space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Activity size={18} />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider">Shadow-Mode Telemetry &amp; Scorecards</h2>
            <p className="text-xs text-text-muted">
              Phase 2 research-only reference feeds &amp; independent provisional scorecards.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={loadTelemetry}
          disabled={isLoading}
          className="h-8 px-3 text-[9px] font-black uppercase gap-1.5 w-fit"
        >
          <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
          Refresh Shadow Feeds
        </Button>
      </div>

      {observations.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {observations.map((obs) => (
            <div key={obs.providerId} className="p-3.5 rounded-xl bg-elevated/40 border border-border-subtle flex items-center justify-between">
              <div>
                <div className="text-xs font-black uppercase">{obs.providerName} · {obs.assetSymbol}</div>
                <div className="text-[10px] font-mono text-text-muted">
                  {obs.source} · {obs.latencyMs}ms
                </div>
              </div>
              <div className="text-sm font-mono font-bold text-green">
                ${obs.price.toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {scorecards.map((sc) => (
          <div key={sc.providerId} className="p-3.5 rounded-xl bg-elevated/30 border border-border-subtle space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase">{sc.providerName}</span>
              <Badge variant="outline" className="text-[8px] font-mono uppercase">Provisional</Badge>
            </div>
            <div className="text-[10px] font-mono text-text-muted">
              Operational: <span className="text-foreground font-bold">{sc.operationalReliability}%</span>
            </div>
            <div className="text-[10px] font-mono text-text-muted">
              Integrity: <span className="text-foreground font-bold">{sc.providerIntegrity}%</span>
            </div>
            <div className="text-[10px] font-mono text-text-muted">
              Predictive: <span className="text-foreground font-bold">{sc.predictivePerformance ?? 'N/A (Data)'}</span>
            </div>
          </div>
        ))}
      </div>
    </SpotlightCard>
  );
}
