import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = ['discovered', 'contact_found', 'emailed', 'followed_up', 'unresponsive', 'replied', 'partner', 'declined'];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const prospect = await prisma.dealerProspect.findUnique({ where: { id } });
    if (!prospect) return notFound('Prospect not found');

    const body = await req.json() as {
      status?: string;
      contactEmail?: string;
      contactName?: string;
      notes?: string;
      isPartner?: boolean;
    };

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    const updated = await prisma.dealerProspect.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.contactEmail !== undefined ? { contactEmail: body.contactEmail } : {}),
        ...(body.contactName !== undefined ? { contactName: body.contactName } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        ...(body.isPartner !== undefined ? {
          isPartner: body.isPartner,
          partnerSince: body.isPartner && !prospect.isPartner ? new Date() : prospect.partnerSince,
          status: body.isPartner ? 'partner' : prospect.status,
        } : {}),
      },
    });

    return updated;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const prospect = await prisma.dealerProspect.findUnique({ where: { id } });
    if (!prospect) return notFound('Prospect not found');
    await prisma.dealerProspect.delete({ where: { id } });
    return { deleted: true };
  });
}
