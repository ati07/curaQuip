import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';
import { listAccounts, listLocations } from '@/lib/gbp';
import { COMPANY } from '@/lib/company';

export const dynamic = 'force-dynamic';

export async function POST() {
  return handle(async () => {
    const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
    if (!conn) return { error: 'Not connected' };

    // Strategy 1: Account Management API (requires approved quota)
    try {
      const accountsRes = await listAccounts(conn.accessToken);
      const accounts = accountsRes?.accounts ?? [];
      if (accounts.length) {
        const account = accounts[0];
        const locationsRes = await listLocations(conn.accessToken, account.name);
        const locations = locationsRes?.locations ?? [];
        if (locations.length === 1) {
          await prisma.gBPConnection.update({
            where: { id: 'default' },
            data: {
              accountId: account.name,
              locationId: locations[0].name,
              locationName: locations[0].title,
            },
          });
        }
        return { method: 'account_management', error: null, accounts, locations };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isQuota = msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED');
      if (!isQuota) return { error: `Account API failed: ${msg}`, locations: [] };
      // Quota error — fall through to Strategy 2
    }

    // Strategy 2: Search by business name via Business Information API
    try {
      const res = await fetch(
        'https://mybusinessbusinessinformation.googleapis.com/v1/googleLocations:searchGoogleLocations',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${conn.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            location: {
              title: COMPANY.brandName,
              storefrontAddress: {
                addressLines: [COMPANY.addressLine1],
                locality: COMPANY.city,
                administrativeArea: COMPANY.state,
                regionCode: 'IN',
              },
            },
            resultCount: 5,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(JSON.stringify(data));

      const googleLocations: { name: string; location?: { title?: string } }[] =
        data.googleLocations ?? [];

      const locations = googleLocations.map((l) => ({
        name: l.name,
        title: l.location?.title ?? l.name,
      }));

      if (locations.length === 1) {
        await prisma.gBPConnection.update({
          where: { id: 'default' },
          data: {
            locationId: locations[0].name,
            locationName: locations[0].title,
          },
        });
      }

      return { method: 'search', error: null, locations };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        error: `Both methods failed. Account Management API has quota 0 (apply for access). Business Info search: ${msg.slice(0, 200)}`,
        locations: [],
        hint: 'Find location ID via Chrome DevTools — see instructions below.',
      };
    }
  });
}
