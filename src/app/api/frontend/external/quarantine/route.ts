import { NextResponse } from 'next/server';
import { listQuarantineItems } from '@/lib/quarantine-store';

export async function GET() {
  return NextResponse.json(listQuarantineItems());
}
