import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';
import { webSearch } from '@/lib/web-search';
import { getBraveUsage, consumeBraveBudget, braveResetDate } from '@/lib/brave-budget';

export const dynamic = 'force-dynamic';

// ── Blocklist ─────────────────────────────────────────────────────────────────
// Domains that are structurally bad targets — blocked before saving to DB.
// Keeps the pipeline clean without wasting scrape attempts.
const BLOCKED = new Set([
  // Social / platforms
  'wikipedia.org', 'facebook.com', 'twitter.com', 'x.com', 'linkedin.com',
  'instagram.com', 'youtube.com', 'tiktok.com', 'pinterest.com', 'reddit.com',
  // E-commerce
  'amazon.com', 'amazon.in', 'flipkart.com', 'meesho.com', 'snapdeal.com',
  'nykaa.com', 'healthkart.com', '1mg.com', 'netmeds.com', 'medplusmart.com',
  'pharmeasy.in', 'tatahealth.com',
  // Indian B2B directories
  'indiamart.com', 'dir.indiamart.com', 'tradeindia.com', 'sulekha.com',
  'justdial.com', 'getdistributors.com', 'exportersindia.com',
  // Large Indian hospital chains / booking
  'practo.com', 'apollo247.com', 'fortishealthcare.com', 'maxhealthcare.in',
  'manipalhospitals.com', 'nh.org.in', 'narayanahealth.org', 'medanta.org',
  // Research / academic / journals
  'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov', 'researchgate.net',
  'academia.edu', 'springer.com', 'nature.com', 'wiley.com',
  'sciencedirect.com', 'journals.plos.org', 'bmj.com', 'thelancet.com',
  'publications.ersnet.org', 'semanticscholar.org',
  // Market research
  'statista.com', 'imarcgroup.com', 'mordorintelligence.com',
  'grandviewresearch.com', 'marketsandmarkets.com', 'researchandmarkets.com',
  'globenewswire.com', 'businesswire.com', 'prnewswire.com',
  // Major news / finance
  'reuters.com', 'bloomberg.com', 'forbes.com', 'wsj.com', 'nytimes.com',
  'theguardian.com', 'thehindu.com', 'hindustantimes.com',
  'timesofindia.com', 'economictimes.indiatimes.com', 'ndtv.com',
  'dnb.com', 'dnb.co.in', 'bajajfinserv.in', 'bankbazaar.com',
  // Sports / entertainment
  'espn.com', 'espncricinfo.com', 'africa.espn.com',
  // Link brokers (spam farms)
  'myguestposts.com', 'adsy.com', 'fatjoe.com', 'guestpostservice.com',
  // Large equipment / pharma
  'philips.com', 'resmed.com', 'devilbiss.com', 'invacare.com',
  // International healthcare aggregators
  'mckesson.com', 'apria.com', 'lincare.com', 'addus.com', 'sondercare.com',
  'homemedical.thedacare.org', 'hduhealthcare.com', 'alltrade.ae',
  // Sleep foundations (very editorial — never accept outside content)
  'sleepapnea.org', 'sleepfoundation.org', 'bleepsleep.com',
  // Known bad from past results
  'medindia.net', 'naturalnews.com', 'drjudymorgan.com',
  'kinjalhomehealthcare.com', 'mediaid.in', 'medilinkhealthcare.in',
  'vibrantcolours.in', 'helpmedicalsupplies.com', 'oxygentimes.com',
  // Indian home healthcare / medical equipment competitors
  'airrescuers.in', 'bhnhomehealthcare.com', 'elderliving.in',
  'getwellgo.com', 'meddeygo.com', 'newlifecaresurgical.com',
  'phehealthcare.com', 'psghospitals.com', 'rudrabrothers.in',
  // Market research / business intelligence
  'bonafideresearch.com', 'delveinsight.com', 'techsciresearch.com',
  'marketresearchfuture.com',
  // News / business media
  'livemint.com', 'entrepreneur.com', 'yahoo.com',
  // Content aggregators / warranty / unrelated SaaS
  'feedspot.com', 'onsitego.com',
  // Major hospital systems that only publish internal content
  'clevelandclinic.org',
]);

// TLDs that never accept guest posts or link inserts
const BLOCKED_TLDS = ['.gov', '.edu', '.ac.in', '.gov.in', '.nic.in', '.ac.uk', '.mil'];

function isBlocked(domain: string, goal: string): boolean {
  const d = domain.toLowerCase();
  if (BLOCKED.has(d) || [...BLOCKED].some((b) => d.endsWith('.' + b))) return true;
  if (goal === 'guest_post' || goal === 'link_insert') {
    if (BLOCKED_TLDS.some((t) => d.endsWith(t))) return true;
  }
  return false;
}

// ── Query templates ───────────────────────────────────────────────────────────
// "blog India" steers Brave toward small independent health blogs instead of
// corporate sites, hospital chains, and research databases.
// Goal-specific anchor phrases then narrow to sites that actively accept
// outside contributions or already curate external links.
const GOAL_QUALIFIERS: Record<string, string[]> = {
  guest_post: [
    'health blog India "write for us"',
    'wellness blog India "guest post"',
    'medical blog India "contributor guidelines"',
    'India blog "submit a guest post" health',
    'health India blog "accept guest posts"',
  ],
  link_insert: [
    'health blog India "useful links"',
    'wellness blog India "recommended resources"',
    'medical blog India "further reading"',
    'India health blog "helpful resources"',
    'wellness India blog "related articles"',
  ],
  resource_page: [
    'health blog India "recommended resources"',
    'wellness India blog "best tools"',
    'medical India blog "useful websites"',
    'India health blog "top resources"',
    'wellness India "tools and resources"',
  ],
  broken_link: [
    'health blog India "resources"',
    'wellness India blog "useful links"',
    'medical blog India "related links"',
    'India health blog "external links"',
  ],
};

// Top offenders excluded directly in query string — Google supports -site: operator
const SEARCH_EXCLUSIONS = [
  'wikipedia.org', 'linkedin.com', 'amazon.com', 'indiamart.com',
  'facebook.com', 'statista.com', 'researchgate.net', 'tradeindia.com',
].map((d) => `-site:${d}`).join(' ');

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// ── Route ─────────────────────────────────────────────────────────────────────

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const qualifiers = GOAL_QUALIFIERS[campaign.goal];
    if (!qualifiers) return badRequest('Unknown campaign goal');

    // Domains already in this campaign — skip on re-run
    const existing = await prisma.bLProspect.findMany({
      where: { campaignId: id },
      select: { domain: true },
    });
    const seen = new Set(existing.map((p) => p.domain));

    const toCreate: { campaignId: string; url: string; domain: string; title: string | null; description: string | null }[] = [];

    // 2 pages × 20 results = up to 40 results per qualifier, 10 API calls per run
    const PAGES = 2;
    const totalCallsNeeded = qualifiers.length * PAGES;

    const { remaining } = await getBraveUsage();
    if (remaining <= 0) {
      return {
        created: 0,
        total: existing.length,
        message: `Brave Search monthly limit reached (1000/1000). Resets on ${braveResetDate()}.`,
      };
    }

    // Run only as many calls as the budget allows
    const maxCalls = Math.min(totalCallsNeeded, remaining);
    let callsMade = 0;

    outer: for (const qualifier of qualifiers) {
      const query = `${campaign.keyword} ${qualifier} ${SEARCH_EXCLUSIONS}`;
      for (let page = 0; page < PAGES; page++) {
        if (callsMade >= maxCalls) break outer;
        try {
          const results = await webSearch(query, 20, page * 20);
          callsMade++;
          for (const r of results) {
            const domain = extractDomain(r.url);
            if (seen.has(domain)) continue;
            if (domain.includes('zimedcare')) continue;
            if (isBlocked(domain, campaign.goal)) continue;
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
          callsMade++; // count failed calls too — API still charged
          console.error(`[bl-search] Query failed (page ${page}): "${query}":`, err);
        }
      }
    }

    const { remaining: remainingAfter } = await consumeBraveBudget(callsMade);

    const budgetWarning = callsMade < totalCallsNeeded
      ? ` (budget limited: ${callsMade}/${totalCallsNeeded} queries run, ${remainingAfter} remaining this month)`
      : '';

    if (!toCreate.length) {
      return { created: 0, total: existing.length, braveRemaining: remainingAfter, message: `No new prospects found.${budgetWarning}` };
    }

    await prisma.bLProspect.createMany({ data: toCreate });

    return {
      created: toCreate.length,
      total: existing.length + toCreate.length,
      braveRemaining: remainingAfter,
      ...(budgetWarning && { message: `Found ${toCreate.length} prospects.${budgetWarning}` }),
    };
  });
}
