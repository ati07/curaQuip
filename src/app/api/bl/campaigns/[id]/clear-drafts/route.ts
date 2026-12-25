import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    // Only delete unsent drafts — never touch emails that were actually sent
    const result = await prisma.bLEmail.deleteMany({
      where: { prospect: { campaignId: id }, type: 'outreach', sentAt: null },
    });

    return { deleted: result.count };
  });
}
