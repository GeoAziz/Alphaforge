import { NextRequest, NextResponse } from 'next/server';
import { resolveQuarantineItem } from '@/lib/quarantine-store';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const body = await req.json();
  const decision =
    body.decision === 'RESOLVED_APPROVED' ? 'RESOLVED_APPROVED' : 'RESOLVED_REJECTED';
  const updated = resolveQuarantineItem(eventId, decision, body.resolutionNote);
  if (!updated) {
    return NextResponse.json({ error: 'Quarantine item not found' }, { status: 404 });
  }
  return NextResponse.json(updated);
}
