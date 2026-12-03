import { NextRequest } from 'next/server';
import { proxyWorkspaceRequest } from '@/lib/charting/workspace-proxy';

export const runtime = 'nodejs';

interface RouteContext {
  params: Promise<{ workspaceId: string }>;
}

async function workspacePath(context: RouteContext): Promise<string> {
  const { workspaceId } = await context.params;
  return `/${encodeURIComponent(workspaceId)}`;
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyWorkspaceRequest(request, await workspacePath(context));
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyWorkspaceRequest(request, await workspacePath(context));
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const query = request.nextUrl.searchParams.toString();
  return proxyWorkspaceRequest(request, `${await workspacePath(context)}${query ? `?${query}` : ''}`);
}
