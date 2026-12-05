import { NextResponse } from 'next/server';
import { getOAuthUrl } from '@/lib/gbp';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { origin } = new URL(req.url);
  const redirectUri = `${origin}/api/gbp/callback`;
  const url = getOAuthUrl(redirectUri);
  return NextResponse.redirect(url);
}
