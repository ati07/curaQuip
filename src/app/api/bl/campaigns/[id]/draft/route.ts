import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { generateDraft } from '@/lib/bl-draft';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    // Only draft for prospects that have an email but no draft yet
    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'email_found' },
      include: { emails: { where: { type: 'outreach' } } },
    });

    const toDraft = prospects.filter((p) => p.emails.length === 0);

    if (!toDraft.length) {
      return { drafted: 0, message: 'No prospects ready for drafting (need email_found status with no existing draft).' };
    }

    let drafted = 0;
    let failed = 0;

    for (const prospect of toDraft) {
      try {
        const { subject, body } = await generateDraft({
          domain: prospect.domain,
          title: prospect.title,
          url: prospect.url,
          goal: campaign.goal,
          keyword: campaign.keyword,
          template: campaign.template,
        });

        await prisma.bLEmail.create({
          data: { prospectId: prospect.id, subject, body, type: 'outreach' },
        });

        drafted++;
      } catch (err) {
        console.error(`[bl/draft] Failed for ${prospect.domain}:`, err);
        failed++;
      }
    }

    return { drafted, failed, total: toDraft.length };
  });
}
