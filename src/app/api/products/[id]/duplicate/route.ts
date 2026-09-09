import { productRepo } from '@/lib/repositories';
import { handle, notFound, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const copy = await productRepo.duplicate(id);
    return copy ? created(copy) : notFound('Product not found');
  });
}
