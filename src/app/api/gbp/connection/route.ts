import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const { locationId, locationName } = body;
    if (!locationId || typeof locationId !== 'string') return badRequest('locationId is required');

    const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
    if (!conn) return badRequest('Not connected yet — connect with Google first');

    const updated = await prisma.gBPConnection.update({
      where: { id: 'default' },
      data: {
        locationId: locationId.trim(),
        locationName: locationName ? String(locationName).trim() : locationId.trim(),
      },
    });
    return updated;
  });
}
