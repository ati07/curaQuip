import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

const GOAL_SUFFIXES: Record<string, string[]> = {
  guest_post:    ['"write for us"', '"guest post"', '"contribute"', '"submit a post"', '"become a contributor"'],
  link_insert:   ['"resources"', '"useful links"', '"recommended sites"', '"further reading"', '"external links"'],
  resource_page: ['"best tools"', '"top sites"', '"recommended resources"', '"tools and resources"', '"useful websites"'],
  broken_link:   ['"resources"', '"links"', '"useful sites"', '"external resources"', '"related links"'],
};

interface BraveResult {
  url: string;
  title: string;
  description: string;
}

async function braveSearch(query: string, count = 10): Promise<BraveResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw new Error('BRAVE_SEARCH_API_KEY not set');

  const url = new URL('https://api.search.brave.com/res/v1/web/search');
  url.searchParams.set('q', query);
  url.searchParams.set('count', String(count));
  url.searchParams.set('safesearch', 'moderate');
  url.searchParams.set('text_decorations', '0');

  const res = await fetch(url.toString(), {
    headers: {
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip',
      'X-Subscription-Token': key,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Brave API error ${res.status}: ${body}`);
  }

  const data = await res.json() as { web?: { results?: { url: string; title: string; description: string }[] } };
  return data.web?.results ?? [];
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const suffixes = GOAL_SUFFIXES[campaign.goal];
    if (!suffixes) return badRequest('Unknown campaign goal');

    // Run up to 5 query variants, 20 results each = up to 100 prospects
    const seen = new Set<string>();
    const toCreate: { campaignId: string; url: string; domain: string; title: string | null; description: string | null }[] = [];

    // Skip domains already in this campaign to avoid duplicates on re-run
    const existing = await prisma.bLProspect.findMany({
      where: { campaignId: id },
      select: { domain: true },
    });
    existing.forEach((p) => seen.add(p.domain));

    for (const suffix of suffixes) {
      const query = `${campaign.keyword} ${suffix}`;
      try {
        const results = await braveSearch(query, 20);
        for (const r of results) {
          const domain = extractDomain(r.url);
          // Skip duplicates and Zimedcare itself
          if (seen.has(domain) || domain.includes('zimedcare')) continue;
          seen.add(domain);
          toCreate.push({
            campaignId: id,
            url: r.url,
            domain,
            title: r.title || null,
            description: r.description || null,
          });
        }
      } catch (err) {
        // Log but don't abort — partial results are still useful
        console.error(`Brave search failed for query "${query}":`, err);
      }
    }

    if (!toCreate.length) {
      return { created: 0, message: 'No new prospects found (all domains already in this campaign).' };
    }

    await prisma.bLProspect.createMany({ data: toCreate });

    return { created: toCreate.length, total: existing.length + toCreate.length };
  });
}
