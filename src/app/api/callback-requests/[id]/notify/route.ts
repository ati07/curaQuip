import { prisma } from '@/lib/prisma';
import { notifyCallbackRequest } from '@/lib/notifications';
import { handle, notFound } from '@/lib/api-helpers';
import type { CallbackRequest } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const row = await prisma.callbackRequest.findUnique({ where: { id } });
    if (!row) return notFound('Callback request not found');
    const cbr = row.data as unknown as CallbackRequest;
    await notifyCallbackRequest(cbr);
    return { success: true };
  });
}
