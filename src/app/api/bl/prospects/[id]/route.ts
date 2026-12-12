import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

const VALID_STATUSES = ['discovered', 'email_found', 'emailed', 'followed_up', 'replied', 'article_sent', 'linked', 'rejected'];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const { id } = await params;
    const body = await req.json() as { status?: string; linkedUrl?: string };

    const prospect = await prisma.bLProspect.findUnique({ where: { id } });
    if (!prospect) return notFound('Prospect not found');

    const data: Record<string, string> = {};
    if (body.status) {
      if (!VALID_STATUSES.includes(body.status)) {
        return badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`);
      }
      data.status = body.status;
    }
    if (body.linkedUrl !== undefined) data.linkedUrl = body.linkedUrl;

    return prisma.bLProspect.update({ where: { id }, data });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const prospect = await prisma.bLProspect.findUnique({ where: { id } });
    if (!prospect) return notFound('Prospect not found');
    await prisma.bLProspect.delete({ where: { id } });
    return { deleted: true };
  });
}
