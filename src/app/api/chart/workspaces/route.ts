import { NextRequest } from 'next/server';
import { proxyWorkspaceRequest } from '@/lib/charting/workspace-proxy';

export const runtime = 'nodejs';

export function GET(request: NextRequest) {
  return proxyWorkspaceRequest(request, '');
}

export function POST(request: NextRequest) {
  return proxyWorkspaceRequest(request, '');
}
