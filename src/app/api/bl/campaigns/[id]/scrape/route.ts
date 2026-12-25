import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { scrapeContactEmail } from '@/lib/bl-scraper';

export const dynamic = 'force-dynamic';
export const maxDuration = 55; // Stay under Vercel Hobby 60 s limit

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    // `take` limits how many prospects are processed per call so the function
    // stays well inside the 60 s serverless limit (~8 s per domain worst case).
    let take = 5;
    try {
      const body = await req.json() as { take?: number };
      if (typeof body.take === 'number') take = Math.min(Math.max(1, body.take), 20);
    } catch { /* no body — use default */ }

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'discovered', siteContent: null },
      take,
    });

    // Count total remaining BEFORE processing so the caller knows whether to loop
    const remaining = await prisma.bLProspect.count({
      where: { campaignId: id, status: 'discovered', siteContent: null },
    });

    if (!prospects.length) {
      return { scraped: 0, found: 0, remaining: 0, message: 'No unscraped prospects in this campaign.' };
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
        await prisma.bLProspect.update({
          where: { id: prospect.id },
          data: { siteContent: 'scrape:no_email' },
        });
      }
    }

    // Remaining after this batch
    const stillRemaining = await prisma.bLProspect.count({
      where: { campaignId: id, status: 'discovered', siteContent: null },
    });

    return { scraped: prospects.length, found, remaining: stillRemaining };
  });
}
