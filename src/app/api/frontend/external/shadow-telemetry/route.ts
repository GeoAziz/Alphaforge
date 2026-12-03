import { NextResponse } from 'next/server';
import { fetchShadowObservations, getProvisionalScorecards } from '@/lib/shadow-connectors';

export async function GET() {
  const observations = await fetchShadowObservations();
  const scorecards = getProvisionalScorecards();
  return NextResponse.json({ observations, scorecards });
}
