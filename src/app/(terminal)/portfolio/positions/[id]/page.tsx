'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Activity, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function PositionDetailPage() {
  const params = useParams<{ id: string }>();
  const { positions } = useSubscriberContext();
  const positionId = params?.id ?? '';
  const position = positions.find((p) => p.id === positionId) ?? positions[0];

  if (!position) {
    return (
      <div className="space-y-4">
        <Link
          href="/portfolio/positions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Back to Positions
        </Link>
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Position <span className="font-mono">{positionId}</span> not found.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/portfolio/positions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Back to Positions
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-black font-mono uppercase">{position.instrument}</h1>
          <Badge variant={position.direction === 'LONG' ? 'default' : 'destructive'}>{position.direction}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Position ID <span className="font-mono">{position.id}</span> · Strategy{' '}
          <span className="font-mono">{position.strategyName}</span>
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Quantity</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-black font-mono">{position.quantity}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Entry / Mark</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-black font-mono">
            \${position.entryPrice.toLocaleString()} / \${position.currentPrice.toLocaleString()}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Unrealized PnL</CardTitle>
          </CardHeader>
          <CardContent
            className={`text-xl font-black font-mono ${
              position.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {position.unrealizedPnl >= 0 ? '+' : ''}\${position.unrealizedPnl.toLocaleString()}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-black uppercase flex items-center gap-2">
            <Activity size={15} /> Risk &amp; Venue Telemetry
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="flex justify-between rounded-lg border border-border/60 p-3">
            <span className="text-muted-foreground">Custody Model</span>
            <span className="font-mono font-bold">{position.custodyModel}</span>
          </div>
          <div className="flex justify-between rounded-lg border border-border/60 p-3">
            <span className="text-muted-foreground">Status</span>
            <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
              <ShieldCheck size={13} /> Monitored
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
