import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const photo = await prisma.gBPPhoto.findUnique({ where: { id } });
    if (!photo) return notFound('Photo not found');
    await prisma.gBPPhoto.delete({ where: { id } });
    return { ok: true };
  });
}
