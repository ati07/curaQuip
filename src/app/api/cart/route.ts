import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { cartRepo } from '@/lib/repositories';
import type { CartItem } from '@/types';

export const dynamic = 'force-dynamic';

// Signed-in user's server-persisted cart. Guests use localStorage only; the
// proxy already returns 401 here without a session, but we re-check defensively.

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const items = await cartRepo.get(session.sub);
  return NextResponse.json({ items });
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: 'Expected { items: CartItem[] }' }, { status: 400 });
  }
  const items = await cartRepo.set(session.sub, body.items as CartItem[]);
  return NextResponse.json({ items });
}
