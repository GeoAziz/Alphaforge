import { NextRequest, NextResponse } from 'next/server';

export async function proxyWorkspaceRequest(request: NextRequest, path: string): Promise<NextResponse> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return NextResponse.json({ error: 'Chart workspace API is not configured' }, { status: 503 });
  }

  const upstreamUrl = `${backendUrl.replace(/\/$/, '')}/api/v1/chart/workspaces${path}`;
  const method = request.method.toUpperCase();
  const headers = new Headers({ Authorization: authorization });
  let body: string | undefined;
  if (method !== 'GET' && method !== 'DELETE') {
    headers.set('Content-Type', 'application/json');
    body = await request.text();
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const responseBody = await upstream.arrayBuffer();
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Chart workspace service is unavailable' }, { status: 503 });
  }
}
