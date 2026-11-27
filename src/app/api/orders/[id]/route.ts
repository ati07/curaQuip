import { orderRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const updated = body._generalUpdate
      ? await orderRepo.update(id, body.updates)
      : await orderRepo.updateStatus(id, body.status, body.note);
    return updated ?? notFound('Order not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await orderRepo.delete(id);
    return { deleted: true };
  });
}
