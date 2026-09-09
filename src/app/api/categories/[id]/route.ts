import { categoryRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const updated = await categoryRepo.update(id, await req.json());
    return updated ?? notFound('Category not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => ({ success: await categoryRepo.delete(id) }));
}
