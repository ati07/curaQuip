import { callbackRequestRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const { status } = await req.json();
    const updated = await callbackRequestRepo.updateStatus(id, status);
    return updated ?? notFound('Callback request not found');
  });
}
