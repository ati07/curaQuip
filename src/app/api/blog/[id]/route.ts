import { blogRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const updated = await blogRepo.update(id, await req.json());
    return updated ?? notFound('Blog post not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => ({ success: await blogRepo.delete(id) }));
}
