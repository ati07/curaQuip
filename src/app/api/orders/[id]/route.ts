import { orderRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const session = await getSession();
    const updated = body._generalUpdate
      ? await orderRepo.update(id, body.updates)
      : await orderRepo.updateStatus(id, body.status, body.note);
    if (!updated) return notFound('Order not found');
    if (body.status) {
      logActivity({
        event: 'ORDER_STATUS_UPDATED',
        source: 'dashboard',
        actorName: session?.name,
        message: `Order ${updated.orderNumber} status → ${body.status}`,
        metadata: { orderId: id, orderNumber: updated.orderNumber, status: body.status },
      });
    }
    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await orderRepo.delete(id);
    return { deleted: true };
  });
}
