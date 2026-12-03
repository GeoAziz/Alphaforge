import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, ingestTradingViewWebhook } from '@/lib/external-signals-store';

export async function POST(req: NextRequest) {
  const sourceIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  const rate = checkRateLimit(sourceIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Rate limit exceeded (max 30 requests/minute)' },
      { status: 429 }
    );
  }

  const timestampHeader = req.headers.get('x-alphaforge-timestamp');
  if (timestampHeader) {
    const ts = Number(timestampHeader);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) {
      return NextResponse.json(
        { ok: false, error: 'Webhook timestamp outside 300s replay window' },
        { status: 401 }
      );
    }
  }

  const rawBody = await req.text();
  const signatureHeader =
    req.headers.get('x-alphaforge-signature') ||
    req.headers.get('x-hub-signature-256');
  const tokenParam = req.nextUrl.searchParams.get('token');
  const userIdParam = req.nextUrl.searchParams.get('userId');

  const result = ingestTradingViewWebhook({
    rawBody,
    sourceIp,
    signatureHeader,
    tokenParam,
    userIdParam,
  });

  return NextResponse.json(
    {
      ok: result.ok,
      event: result.event,
      signal: result.signal,
      error: result.error,
    },
    { status: result.statusCode }
  );
}
