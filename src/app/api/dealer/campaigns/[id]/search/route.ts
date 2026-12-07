import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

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

interface BraveResult {
  url: string;
  title: string;
  description: string;
}

async function braveSearch(query: string, count = 20): Promise<BraveResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY_DEALER ?? process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw new Error('BRAVE_SEARCH_API_KEY_DEALER (or BRAVE_SEARCH_API_KEY) not set');

  const url = new URL('https://api.search.brave.com/res/v1/web/search');
  url.searchParams.set('q', query);
  url.searchParams.set('count', String(count));
  url.searchParams.set('safesearch', 'moderate');
  url.searchParams.set('text_decorations', '0');

  const res = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip',
      'X-Subscription-Token': key,
    },
  });

  if (!res.ok) throw new Error(`Brave API ${res.status}: ${await res.text()}`);
  const data = await res.json() as { web?: { results?: BraveResult[] } };
  return data.web?.results ?? [];
}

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

    for (const baseQuery of queries) {
      const query = `${baseQuery} ${cityLabel}`;
      try {
        const results = await braveSearch(query, 20);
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
        console.error(`[dealer-search] Query failed: "${query}":`, err);
      }
    }

    if (!toCreate.length) return { created: 0, message: 'No new dealers found' };

    await prisma.dealerProspect.createMany({ data: toCreate });
    return { created: toCreate.length };
  });
}
