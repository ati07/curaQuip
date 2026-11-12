import { marqueeRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const existing = (await marqueeRepo.getAll()).find((m) => m.id === id);
    if (!existing) return notFound();
    return marqueeRepo.save({ ...existing, ...body }, id);
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(() => marqueeRepo.delete(id));
}
