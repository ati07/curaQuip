import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';
import { listAccounts, listLocations } from '@/lib/gbp';

export const dynamic = 'force-dynamic';

// Tries to auto-detect accounts + locations using the stored token.
export async function POST() {
  return handle(async () => {
    const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
    if (!conn) return { error: 'Not connected' };

    // Try to list accounts
    let accounts: { name: string; accountName: string }[] = [];
    try {
      const res = await listAccounts(conn.accessToken);
      accounts = res?.accounts ?? [];
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { error: `listAccounts failed: ${msg}`, accounts: [], locations: [] };
    }

    if (!accounts.length) return { error: null, accounts: [], locations: [] };

    // Try to list locations for first account
    const account = accounts[0];
    let locations: { name: string; title: string }[] = [];
    try {
      const res = await listLocations(conn.accessToken, account.name);
      locations = res?.locations ?? [];
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { error: `listLocations failed: ${msg}`, accounts, locations: [] };
    }

    // Auto-save if exactly one location found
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

    return { error: null, accounts, locations };
  });
}
