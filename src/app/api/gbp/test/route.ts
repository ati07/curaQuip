import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getValidToken } from '@/lib/gbp';

export const dynamic = 'force-dynamic';

// Diagnostic endpoint — tests GBP API connectivity end-to-end.
// Remove after confirming the agent works.
export async function GET() {
  const steps: Record<string, unknown> = {};

  // Step 1: DB connection
  try {
    const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
    steps.connection = conn
      ? { accountId: conn.accountId, locationId: conn.locationId, locationName: conn.locationName, tokenExpiry: conn.expiresAt }
      : null;
  } catch (err) {
    return NextResponse.json({ error: 'DB failed', detail: String(err) }, { status: 500 });
  }

  if (!steps.connection) {
    return NextResponse.json({ error: 'Not connected', steps });
  }

  // Step 2: Get valid token (refresh if needed)
  let token: string;
  try {
    token = await getValidToken();
    steps.token = 'ok';
  } catch (err) {
    steps.token = `failed: ${String(err)}`;
    return NextResponse.json({ error: 'Token failed', steps });
  }

  // Step 3: Call GBP v4 reviews endpoint
  const conn = steps.connection as { locationId: string };
  const reviewsUrl = `https://mybusiness.googleapis.com/v4/${conn.locationId}/reviews?pageSize=5`;
  try {
    const res = await fetch(reviewsUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();
    steps.reviews_api = { status: res.status, url: reviewsUrl, body };
  } catch (err) {
    steps.reviews_api = { error: String(err) };
  }

  return NextResponse.json({ steps });
}
