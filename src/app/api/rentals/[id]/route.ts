import { rentalRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const dynamic = 'force-dynamic';

// Handles both status updates ({ status }) and extensions ({ extendMonths }).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const session = await getSession();
    const updated =
      typeof body.extendMonths === 'number'
        ? await rentalRepo.extendRental(id, body.extendMonths)
        : body._generalUpdate
        ? await rentalRepo.update(id, body.updates)
        : await rentalRepo.updateStatus(id, body.status);
    if (!updated) return notFound('Rental not found');
    if (body.status) {
      logActivity({
        event: 'RENTAL_STATUS_UPDATED',
        source: 'dashboard',
        actorName: session?.name,
        message: `Rental ${updated.rentalId} (${updated.productName}) status → ${body.status}`,
        metadata: { rentalId: id, rentalRecordId: updated.rentalId, status: body.status },
      });
    } else if (typeof body.extendMonths === 'number') {
      logActivity({
        event: 'RENTAL_EXTENDED',
        source: 'dashboard',
        actorName: session?.name,
        message: `Rental ${updated.rentalId} extended by ${body.extendMonths} month(s)`,
        metadata: { rentalId: id, extendMonths: body.extendMonths },
      });
    }
    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await rentalRepo.delete(id);
    return { deleted: true };
  });
}
