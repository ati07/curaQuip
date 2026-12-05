import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { exchangeCode, listAccounts, listLocations } from '@/lib/gbp';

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

    step = 'list_accounts';
    const accountsRes = await listAccounts(tokens.access_token);
    const accounts = accountsRes?.accounts;
    if (!accounts?.length) {
      return NextResponse.redirect(`${origin}/admin/gbp-agent?error=no_accounts`);
    }
    const account = accounts[0];

    step = 'list_locations';
    const locationsRes = await listLocations(tokens.access_token, account.name);
    const locations = locationsRes?.locations;
    if (!locations?.length) {
      return NextResponse.redirect(`${origin}/admin/gbp-agent?error=no_locations`);
    }
    const location = locations[0];

    step = 'save_db';
    await prisma.gBPConnection.upsert({
      where: { id: 'default' },
      create: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        accountId: account.name,
        locationId: location.name,
        locationName: location.title,
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        accountId: account.name,
        locationId: location.name,
        locationName: location.title,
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
