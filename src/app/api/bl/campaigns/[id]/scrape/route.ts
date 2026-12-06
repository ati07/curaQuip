import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { scrapeContactEmail } from '@/lib/bl-scraper';

export const dynamic = 'force-dynamic';

// Scraping is slow — allow up to 5 minutes for a full campaign
export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    // Only scrape prospects not yet attempted (siteContent sentinel marks a prior miss)
    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'discovered', siteContent: null },
    });

    if (!prospects.length) {
      return { scraped: 0, found: 0, message: 'No unscraped prospects in this campaign.' };
    }

    let found = 0;

    for (const prospect of prospects) {
      const { email, source } = await scrapeContactEmail(prospect.url, prospect.domain);

      if (email) {
        await prisma.bLProspect.update({
          where: { id: prospect.id },
          data: { contactEmail: email, siteContent: source, status: 'email_found' },
        });
        found++;
      } else {
        // No email found — mark with sentinel so we don't re-scrape this URL every day
        await prisma.bLProspect.update({
          where: { id: prospect.id },
          data: { siteContent: 'scrape:no_email' },
        });
      }
    }

    return { scraped: prospects.length, found };
  });
}
