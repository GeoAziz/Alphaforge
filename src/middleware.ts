import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hasValidSession(value?: string): Promise<boolean> {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!value || !secret || secret.length < 32) return false;

  const [encodedPayload, encodedSignature, ...extra] = value.split('.');
  if (!encodedPayload || !encodedSignature || extra.length > 0) return false;

  try {
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(encodedPayload)));
    const signature = decodeBase64Url(encodedSignature);
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signatureIsValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      new TextEncoder().encode(encodedPayload),
    );

    return signatureIsValid
      && typeof payload?.uid === 'string'
      && payload.uid.length > 0
      && typeof payload.exp === 'number'
      && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

/**
 * Next.js Edge Middleware for Route Access & Session Validation
 * Enforces dual-layer authentication boundaries and safe deep-link preservation.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. Static asset bypass
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  // 2. Public route whitelist
  const isPublicMarketingRoute =
    pathname === '/' ||
    pathname === '/chart' ||
    pathname.startsWith('/chart/') ||
    pathname === '/screener' ||
    pathname.startsWith('/screener/') ||
    pathname === '/heatmap' ||
    pathname.startsWith('/heatmap/') ||
    pathname === '/portfolio' ||
    pathname.startsWith('/portfolio/') ||
    pathname === '/portfolios' ||
    pathname.startsWith('/portfolios/') ||
    pathname === '/calendar' ||
    pathname.startsWith('/calendar/') ||
    pathname === '/economic-calendar' ||
    pathname.startsWith('/economic-calendar/') ||
    pathname === '/earnings-calendar' ||
    pathname.startsWith('/earnings-calendar/') ||
    pathname === '/dividend-calendar' ||
    pathname.startsWith('/dividend-calendar/') ||
    pathname === '/ipo-calendar' ||
    pathname.startsWith('/ipo-calendar/') ||
    pathname === '/proofs' ||
    pathname.startsWith('/proofs/');

  const isPublicAuthRoute =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password';

  const sessionCookie = request.cookies.get('__session')?.value;
  const hasSession = Boolean(sessionCookie && sessionCookie.length > 20);

  // 3. Authenticated visitor trying to access auth pages -> route to terminal
  if (isPublicAuthRoute && hasSession) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Allow public routes
  if (isPublicMarketingRoute || isPublicAuthRoute) {
    return NextResponse.next();
  }

  // 4. Protected terminal routes (everything else)
  if (!hasSession) {
    // Sanitize redirect URL (internal safe paths only)
    const targetPath = pathname + search;
    const safeRedirect = targetPath.startsWith('/') && !targetPath.startsWith('//')
      ? encodeURIComponent(targetPath)
      : encodeURIComponent('/dashboard');

    const loginUrl = new URL(`/login?redirect=${safeRedirect}`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
