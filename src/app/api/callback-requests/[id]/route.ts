import { callbackRequestRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    // Support both general updates (edit modal) and legacy status-only updates.
    const updated = body.status !== undefined && Object.keys(body).length === 1
      ? await callbackRequestRepo.updateStatus(id, body.status)
      : await callbackRequestRepo.update(id, body);
    return updated ?? notFound('Callback request not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await callbackRequestRepo.delete(id);
    return { success: true };
  });
}
