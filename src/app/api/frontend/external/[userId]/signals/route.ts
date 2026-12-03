import { NextRequest, NextResponse } from 'next/server';
import { getSignals } from '@/lib/external-signals-store';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  return NextResponse.json(getSignals(userId));
}
