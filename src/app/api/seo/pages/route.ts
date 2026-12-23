import { handle, badRequest } from '@/lib/api-helpers';
import { prisma } from '@/lib/prisma';
import { buildReport } from '@/lib/seo/report-builder';
import type { Ga4CollectedData } from '@/lib/seo/ga4-collector';
import type { GscCollectedData } from '@/lib/seo/gsc-collector';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const id      = searchParams.get('snapshotId');
    const section = searchParams.get('section') ?? '';
    const sort    = searchParams.get('sort') ?? 'clicks';
    const limit   = Math.min(parseInt(searchParams.get('limit') ?? '200', 10), 500);

    const snapshot = id
      ? await prisma.seoSnapshot.findUnique({ where: { id } })
      : await prisma.seoSnapshot.findFirst({ orderBy: { pulledAt: 'desc' } });

    if (!snapshot) return badRequest('No snapshot found. Run a refresh first.');

    const [ga4Pages, gscPages, ga4Events, ga4Countries, gscQueries] = await Promise.all([
      prisma.seoGa4Page.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGscPage.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGa4Event.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGa4Country.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGscQuery.findMany({ where: { snapshotId: snapshot.id } }),
    ]);

    const ga4: Ga4CollectedData = {
      pages:     ga4Pages.map(p => ({ path: p.path, section: p.section, sessions: p.sessions, engagedSessions: p.engagedSessions, addToCarts: p.addToCarts, keyEvents: p.keyEvents, engagementRate: p.engagementRate })),
      events:    ga4Events.map(e => ({ eventName: e.eventName, eventCount: e.eventCount })),
      countries: ga4Countries.map(c => ({ country: c.country, sessions: c.sessions, keyEvents: c.keyEvents })),
    };
    const gsc: GscCollectedData = {
      pages:   gscPages.map(p => ({ path: p.path, section: p.section, clicks: p.clicks, impressions: p.impressions, ctr: p.ctr, position: p.position })),
      queries: gscQueries.map(q => ({ path: q.path, query: q.query, clicks: q.clicks, impressions: q.impressions, ctr: q.ctr, position: q.position, brandClass: q.brandClass ?? 'UNAVAILABLE' })),
    };

    const report = buildReport(ga4, gsc);
    let pages = section ? report.joined.filter(p => p.section === section) : report.joined;

    if (sort === 'sessions')    pages = [...pages].sort((a, b) => (b.sessions ?? 0) - (a.sessions ?? 0));
    else if (sort === 'clicks') pages = [...pages].sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0));
    else if (sort === 'position') pages = [...pages].sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
    else if (sort === 'keyEvents') pages = [...pages].sort((a, b) => (b.keyEvents ?? 0) - (a.keyEvents ?? 0));

    return {
      snapshotId:    snapshot.id,
      total:         pages.length,
      sections:      report.sections,
      pages:         pages.slice(0, limit),
      topLeaky:      report.topLeaky,
      hiddenWinners: report.hiddenWinners,
    };
  });
}
