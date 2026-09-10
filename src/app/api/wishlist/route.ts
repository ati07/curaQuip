import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { wishlistRepo } from '@/lib/repositories';

export const dynamic = 'force-dynamic';

// Signed-in user's server-persisted wishlist (array of product ids). Guests use
// localStorage only; the proxy returns 401 here without a session.

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const ids = await wishlistRepo.get(session.sub);
  return NextResponse.json({ ids });
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.ids)) {
    return NextResponse.json({ error: 'Expected { ids: string[] }' }, { status: 400 });
  }
  const ids = await wishlistRepo.set(session.sub, body.ids.filter((x: unknown) => typeof x === 'string'));
  return NextResponse.json({ ids });
}
