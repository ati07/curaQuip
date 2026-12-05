import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { exchangeCode } from '@/lib/gbp';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(`${origin}/admin/gbp-agent?error=access_denied`);
  }

  let step = 'token_exchange';
  try {
    const redirectUri = `${origin}/api/gbp/callback`;
    const tokens = await exchangeCode(code, redirectUri);

    step = 'save_db';
    // Store tokens — location ID will be entered manually in the dashboard
    await prisma.gBPConnection.upsert({
      where: { id: 'default' },
      create: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? '',
        expiresAt: new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000),
        accountId: '',
        locationId: '',
        locationName: 'Not configured',
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? '',
        expiresAt: new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000),
      },
    });

    await prisma.gBPAgentSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });

    return NextResponse.redirect(`${origin}/admin/gbp-agent?connected=1`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[gbp/callback] step=${step}`, msg);
    return NextResponse.redirect(
      `${origin}/admin/gbp-agent?error=server_error&step=${step}&msg=${encodeURIComponent(msg.slice(0, 120))}`,
    );
  }
}
