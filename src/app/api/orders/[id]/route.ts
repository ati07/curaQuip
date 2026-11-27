import { orderRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const { status, note } = await req.json();
    const updated = await orderRepo.updateStatus(id, status, note);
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
