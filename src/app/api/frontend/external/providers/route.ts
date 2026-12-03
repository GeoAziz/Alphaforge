import { NextResponse } from 'next/server';
import { PROVIDER_REGISTRY } from '@/lib/provider-registry';

export async function GET() {
  return NextResponse.json(PROVIDER_REGISTRY);
}
