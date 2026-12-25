import { prisma } from '@/lib/prisma';
import { handle, badRequest, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

const BLOCKED_DOMAINS = [
  'pmc.ncbi.nlm.nih.gov', 'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov',
  'researchgate.net', 'academia.edu', 'semanticscholar.org',
  'sciencedirect.com', 'springer.com', 'nature.com', 'wiley.com',
  'researchandmarkets.com', 'statista.com', 'mordorintelligence.com',
  'grandviewresearch.com', 'marketsandmarkets.com',
  'wikipedia.org', 'facebook.com', 'twitter.com', 'linkedin.com',
  'instagram.com', 'youtube.com', 'amazon.com', 'flipkart.com',
  'espncricinfo.com', 'africa.espn.com', 'espn.com', 'journals.plos.org',
  'google.com', 'google.co.in', 'bing.com', 'yahoo.com', 'msn.com',
];

function isBlocked(domain: string): boolean {
  const d = domain.toLowerCase();
  return BLOCKED_DOMAINS.some((b) => d === b || d.endsWith('.' + b));
}

function normaliseDomain(raw: string): string {
  return raw.toLowerCase().replace(/^www\./, '');
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ snapshotId: string }> },
) {
  return handle(async () => {
    const { snapshotId } = await params;

    const body = await req.json() as {
      campaignName?: string;
      keyword?: string;
      minDomainRank?: number;
      maxProspects?: number;
    };

    const snapshot = await prisma.seoBacklinkSnapshot.findUnique({
      where: { id: snapshotId },
      include: { rows: { orderBy: { domainRank: 'desc' } } },
    });
    if (!snapshot) return notFound('Snapshot not found');

    const competitorDomain = normaliseDomain(snapshot.domain);
    const minDr  = typeof body.minDomainRank === 'number' ? body.minDomainRank : 10;
    const maxP   = typeof body.maxProspects  === 'number' ? Math.min(body.maxProspects, 500) : 200;
    const name   = body.campaignName?.trim() || `${competitorDomain} Competitor Outreach`;
    const keyword = body.keyword?.trim() || 'medical equipment rental India';

    // Get all domains already in any BL campaign to skip re-prospecting
    const existing = await prisma.bLProspect.findMany({ select: { domain: true } });
    const existingDomains = new Set(existing.map((p) => normaliseDomain(p.domain)));

    // Always exclude the competitor and zimedcare itself
    existingDomains.add(competitorDomain);
    existingDomains.add('zimedcare.com');

    // Filter rows: deduplicate, blocklist, min DR
    const seenDomains = new Set<string>();
    const eligible = snapshot.rows.filter((row) => {
      const d = normaliseDomain(row.referringDomain);
      if (seenDomains.has(d)) return false;
      seenDomains.add(d);
      if (isBlocked(d)) return false;
      if (existingDomains.has(d)) return false;
      if (row.domainRank !== null && row.domainRank < minDr) return false;
      return true;
    }).slice(0, maxP);

    if (!eligible.length) {
      return badRequest(
        'No eligible domains after filtering. Try lowering Min DR or pulling more backlinks for this competitor.',
      );
    }

    const template = `Hi,

I was researching the home healthcare space and noticed you linked to ${snapshot.domain}. We run Zimedcare — home medical equipment rental in Mumbai (oxygen concentrators, CPAP/BiPAP, hospital beds).

If you're keeping that resource updated, would you consider including Zimedcare too? Happy to share more details.

Ibrahim / Zimedcare
+91 7977336546`;

    const campaign = await prisma.bLCampaign.create({
      data: { name, keyword, goal: 'link_insert', template },
    });

    await prisma.bLProspect.createMany({
      data: eligible.map((row) => ({
        campaignId: campaign.id,
        url:    `https://${normaliseDomain(row.referringDomain)}`,
        domain: normaliseDomain(row.referringDomain),
        title:  null,
      })),
      skipDuplicates: true,
    });

    return {
      campaignId:   campaign.id,
      campaignName: campaign.name,
      created:      eligible.length,
      skipped:      snapshot.rows.length - eligible.length,
      total:        snapshot.rows.length,
    };
  });
}
