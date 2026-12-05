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

  try {
    const redirectUri = `${origin}/api/gbp/callback`;
    const tokens = await exchangeCode(code, redirectUri);

    // Fetch the first account + location automatically
    const { accounts } = await listAccounts(tokens.access_token);
    if (!accounts?.length) {
      return NextResponse.redirect(`${origin}/admin/gbp-agent?error=no_accounts`);
    }
    const account = accounts[0];

    const { locations } = await listLocations(tokens.access_token, account.name);
    if (!locations?.length) {
      return NextResponse.redirect(`${origin}/admin/gbp-agent?error=no_locations`);
    }
    const location = locations[0];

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

    // Seed default settings if not present
    await prisma.gBPAgentSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });

    return NextResponse.redirect(`${origin}/admin/gbp-agent?connected=1`);
  } catch (err) {
    console.error('[gbp/callback]', err);
    return NextResponse.redirect(`${origin}/admin/gbp-agent?error=server_error`);
  }
}
