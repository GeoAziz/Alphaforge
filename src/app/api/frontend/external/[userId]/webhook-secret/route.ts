import { NextRequest, NextResponse } from 'next/server';
import { getWebhookSecret, rotateWebhookSecret } from '@/lib/external-signals-store';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  return NextResponse.json({ webhookSecret: getWebhookSecret(userId) });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  return NextResponse.json({ webhookSecret: rotateWebhookSecret(userId) });
}
