import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { generateDraft } from '@/lib/bl-draft';

export const dynamic = 'force-dynamic';
export const maxDuration = 55;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const prospect = await prisma.bLProspect.findUnique({
      where: { id },
      include: {
        campaign: true,
        emails: { where: { type: 'outreach' } },
      },
    });

    if (!prospect) return notFound('Prospect not found');
    if (!prospect.contactEmail) return { error: 'Prospect has no contact email' };

    // If a draft already exists, return it (idempotent)
    if (prospect.emails.length > 0) {
      const existing = prospect.emails[0];
      return { emailId: existing.id, subject: existing.subject, body: existing.body, existed: true };
    }

    const { campaign } = prospect;

    const { subject, body } = await generateDraft({
      domain: prospect.domain,
      title: prospect.title,
      url: prospect.url,
      goal: campaign.goal,
      keyword: campaign.keyword,
      template: campaign.template,
    });

    const email = await prisma.bLEmail.create({
      data: { prospectId: prospect.id, subject, body, type: 'outreach' },
    });

    return { emailId: email.id, subject, body, existed: false };
  });
}
