import { NextRequest, NextResponse } from 'next/server';
import { getIngestionRule, updateIngestionRule } from '@/lib/external-signals-store';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  return NextResponse.json(getIngestionRule(userId));
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const body = await req.json();
  const updated = updateIngestionRule(userId, {
    minConfidence: typeof body.minConfidence === 'number' ? body.minConfidence : undefined,
    autoExecute: typeof body.autoExecute === 'boolean' ? body.autoExecute : undefined,
    cooldownSeconds: typeof body.cooldownSeconds === 'number' ? body.cooldownSeconds : undefined,
    maxPositionsOpen: typeof body.maxPositionsOpen === 'number' ? body.maxPositionsOpen : undefined,
    riskMultiplier: typeof body.riskMultiplier === 'number' ? body.riskMultiplier : undefined,
  });
  return NextResponse.json(updated);
}
