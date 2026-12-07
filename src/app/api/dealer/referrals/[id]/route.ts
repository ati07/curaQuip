import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const referral = await prisma.dealerReferral.findUnique({ where: { id } });
    if (!referral) return notFound('Referral not found');

    const VALID_STATUSES = ['pending', 'contacted', 'in_progress', 'completed', 'cancelled'];
    const body = await req.json() as {
      status?: string;
      jobValue?: number;
      dealerEarning?: number;
      notes?: string;
    };

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    const updated = await prisma.dealerReferral.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.jobValue !== undefined ? { jobValue: body.jobValue } : {}),
        ...(body.dealerEarning !== undefined ? { dealerEarning: body.dealerEarning } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
      },
    });

    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const referral = await prisma.dealerReferral.findUnique({ where: { id } });
    if (!referral) return notFound('Referral not found');

    await prisma.dealerReferral.delete({ where: { id } });
    return { deleted: true };
  });
}
