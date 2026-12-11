import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { webSearch } from '@/lib/web-search';
import { getBraveUsage, consumeBraveBudget, braveResetDate } from '@/lib/brave-budget';

export const dynamic = 'force-dynamic';

const CITY_LABELS: Record<string, string> = {
  mumbai: 'Mumbai',
  pune: 'Pune',
  lucknow: 'Lucknow',
};

const CATEGORY_QUERIES: Record<string, string[]> = {
  oxygen_concentrator: [
    'oxygen concentrator dealer',
    'oxygen cylinder supplier',
    'home oxygen equipment dealer',
    'COPD medical equipment dealer',
    'oxygen therapy equipment supplier',
  ],
  cpap_bipap: [
    'CPAP machine dealer',
    'BiPAP machine supplier',
    'sleep apnea equipment dealer',
    'CPAP BiPAP medical equipment',
    'respiratory equipment dealer',
  ],
  nebulizer: [
    'nebulizer machine dealer',
    'nebulizer supplier',
    'asthma equipment dealer',
    'compressor nebulizer dealer',
    'respiratory device dealer',
  ],
  all: [
    'medical equipment dealer',
    'home healthcare equipment dealer',
    'hospital equipment supplier',
    'oxygen concentrator CPAP dealer',
    'medical device dealer',
  ],
};

function extractDomain(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const cityLabel = CITY_LABELS[campaign.city] ?? campaign.city;
    const queries = CATEGORY_QUERIES[campaign.productCategory] ?? CATEGORY_QUERIES.all;

    const existing = await prisma.dealerProspect.findMany({
      where: { campaignId: id },
      select: { domain: true, phone: true },
    });
    const seenDomains = new Set(existing.map((p) => p.domain).filter(Boolean) as string[]);

    const toCreate: {
      campaignId: string;
      businessName: string;
      city: string;
      domain: string;
      website: string;
      source: string;
    }[] = [];

    const { remaining } = await getBraveUsage();
    if (remaining <= 0) {
      return { created: 0, message: `Brave Search monthly limit reached (1000/1000). Resets on ${braveResetDate()}.` };
    }

    const maxCalls = Math.min(queries.length, remaining);
    let callsMade = 0;

    for (const baseQuery of queries) {
      if (callsMade >= maxCalls) break;
      const query = `${baseQuery} ${cityLabel}`;
      try {
        const results = await webSearch(query, 10);
        callsMade++;
        for (const r of results) {
          const domain = extractDomain(r.url);
          if (seenDomains.has(domain) || domain.includes('zimedcare')) continue;
          if (['amazon', 'flipkart', 'indiamart', 'justdial', 'tradeindia', 'sulekha'].some((s) => domain.includes(s))) continue;
          seenDomains.add(domain);
          toCreate.push({
            campaignId: id,
            businessName: r.title || domain,
            city: campaign.city,
            domain,
            website: r.url,
            source: 'search',
          });
        }
      } catch (err) {
        callsMade++;
        console.error(`[dealer-search] Query failed: "${query}":`, err);
      }
    }

    const { remaining: remainingAfter } = await consumeBraveBudget(callsMade);

    if (!toCreate.length) return { created: 0, braveRemaining: remainingAfter, message: 'No new dealers found' };

    await prisma.dealerProspect.createMany({ data: toCreate });
    return { created: toCreate.length, braveRemaining: remainingAfter };
  });
}
