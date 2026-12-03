'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ShieldAlert, Sliders } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function SubscribeReviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { activeAccount } = useSubscriberContext();
  const strategyId = params?.id ?? 'strat-1';

  const [allocationUsd, setAllocationUsd] = useState('10000');
  const [maxDrawdownPct, setMaxDrawdownPct] = useState('12');
  const [ackRisk, setAckRisk] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ackRisk) return;
    setSubmitted(true);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href={`/marketplace/${strategyId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} /> Back to Strategy
          </Link>
          <h1 className="text-2xl font-black tracking-tight uppercase">Subscription Review</h1>
          <p className="text-xs text-muted-foreground">
            Strategy <span className="font-mono text-foreground">{strategyId}</span> · Account{' '}
            <span className="font-mono text-foreground">{activeAccount?.label ?? 'Primary'}</span>
          </p>
        </div>
      </div>

      {submitted ? (
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 size={22} />
              <div>
                <h2 className="text-base font-bold">Subscription Request Queued</h2>
                <p className="text-xs text-muted-foreground">
                  Allocation of \${Number(allocationUsd || 0).toLocaleString()} with {maxDrawdownPct}% max drawdown guard is pending activation.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => router.push('/strategies')} className="text-xs font-bold uppercase">
                View My Subscriptions
              </Button>
              <Button variant="outline" onClick={() => router.push('/marketplace')} className="text-xs font-bold uppercase">
                Back to Marketplace
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleConfirm} className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase flex items-center gap-2">
                <Sliders size={15} /> 1 · Allocation Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Allocation Capital (USD)</Label>
                <Input
                  type="number"
                  min={500}
                  step={500}
                  value={allocationUsd}
                  onChange={(e) => setAllocationUsd(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Max Drawdown Guard (%)</Label>
                <Input
                  type="number"
                  min={2}
                  max={50}
                  value={maxDrawdownPct}
                  onChange={(e) => setMaxDrawdownPct(e.target.value)}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase flex items-center gap-2">
                <ShieldAlert size={15} /> 2 · Risk &amp; Execution Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="rounded-lg border border-border/60 bg-background/50 p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Capital</span>
                  <span className="font-mono font-bold">\${Number(allocationUsd || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Drawdown Circuit Breaker</span>
                  <span className="font-mono font-bold">{maxDrawdownPct}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Execution Mode</span>
                  <span className="font-mono font-bold">Non-Custodial API</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ackRisk}
                  onChange={(e) => setAckRisk(e.target.checked)}
                  className="mt-0.5"
                  required
                />
                <span className="text-muted-foreground leading-relaxed">
                  I acknowledge automated execution risk, slippage, and that past strategy performance does not guarantee future returns.
                </span>
              </label>

              <Button type="submit" disabled={!ackRisk} className="w-full text-xs font-black uppercase">
                Confirm Subscription
              </Button>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}
