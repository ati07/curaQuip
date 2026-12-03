import { followUpRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const updated = await followUpRepo.update(id, body);
    if (!updated) return notFound('Follow-up not found');
    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(() => followUpRepo.delete(id));
}
