import { createHmac } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { firebaseConfig } from '@/firebase/config';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  let originIsSame = false;
  try {
    originIsSame = origin !== null && new URL(origin).origin === request.nextUrl.origin;
  } catch {
    originIsSame = false;
  }
  if (!originIsSame) {
    return NextResponse.json({ error: 'Forbidden cross-origin request' }, { status: 403 });
  }

  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site') {
    return NextResponse.json({ error: 'Forbidden cross-origin request' }, { status: 403 });
  }

  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: 'Session authentication is not configured' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const token = (body as { token?: unknown } | null)?.token;
  if (typeof token !== 'string' || !token || token.length > 8192) {
    return NextResponse.json({ error: 'A valid Firebase token is required' }, { status: 400 });
  }

  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || firebaseConfig.apiKey;
  let verificationResponse: Response;
  try {
    verificationResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      },
    );
  } catch {
    return NextResponse.json({ error: 'Firebase authentication is unavailable' }, { status: 503 });
  }

  if (!verificationResponse.ok) {
    const status = verificationResponse.status === 429 || verificationResponse.status >= 500 ? 503 : 401;
    return NextResponse.json(
      { error: status === 503 ? 'Firebase authentication is unavailable' : 'Invalid Firebase token' },
      { status },
    );
  }

  let verification: { users?: Array<{ localId?: string; disabled?: boolean }> };
  try {
    verification = await verificationResponse.json() as {
      users?: Array<{ localId?: string; disabled?: boolean }>;
    };
  } catch {
    return NextResponse.json({ error: 'Invalid Firebase verification response' }, { status: 503 });
  }
  const firebaseUser = verification.users?.[0];
  if (!firebaseUser?.localId || firebaseUser.disabled) {
    return NextResponse.json({ error: 'Invalid Firebase token' }, { status: 401 });
  }

  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = Buffer.from(JSON.stringify({ uid: firebaseUser.localId, exp })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  const response = NextResponse.json({ success: true });

  response.headers.set('Cache-Control', 'no-store');
  response.cookies.set('__session', `${payload}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('__session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
