import { repairRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const dynamic = 'force-dynamic';

// Generic partial update — also backs updateStatus and assignTechnician,
// which just send the relevant fields in the body.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const session = await getSession();
    const updated = await repairRepo.update(id, body);
    if (!updated) return notFound('Repair request not found');
    if (body.status) {
      logActivity({
        event: 'REPAIR_STATUS_UPDATED',
        source: 'dashboard',
        actorName: session?.name,
        message: `Repair ${updated.ticketNumber} status → ${body.status}`,
        metadata: { repairId: id, ticketNumber: updated.ticketNumber, status: body.status },
      });
    }
    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await repairRepo.delete(id);
    return { deleted: true };
  });
}
