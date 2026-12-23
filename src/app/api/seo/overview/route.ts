import { handle, badRequest } from '@/lib/api-helpers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('snapshotId');

    const snapshot = id
      ? await prisma.seoSnapshot.findUnique({ where: { id } })
      : await prisma.seoSnapshot.findFirst({ orderBy: { pulledAt: 'desc' } });

    if (!snapshot) return badRequest('No snapshot found. Run a refresh first.');

    const [ga4Pages, gscPages, gscQueries, ga4Countries, ga4Events] = await Promise.all([
      prisma.seoGa4Page.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGscPage.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGscQuery.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGa4Country.findMany({ where: { snapshotId: snapshot.id } }),
      prisma.seoGa4Event.findMany({ where: { snapshotId: snapshot.id } }),
    ]);

    const totalSessions    = ga4Pages.reduce((s, p) => s + p.sessions, 0);
    const totalKeyEvents   = ga4Pages.reduce((s, p) => s + p.keyEvents, 0);
    const totalClicks      = gscPages.reduce((s, p) => s + p.clicks, 0);
    const totalImpressions = gscPages.reduce((s, p) => s + p.impressions, 0);
    const avgCtr           = totalImpressions > 0 ? totalClicks / totalImpressions : 0;

    const totalImprForPos  = gscPages.reduce((s, p) => s + (p.position != null ? p.impressions : 0), 0);
    const avgPosition      = totalImprForPos > 0
      ? gscPages.reduce((s, p) => s + (p.position != null ? p.position * p.impressions : 0), 0) / totalImprForPos
      : null;

    const topCountries = [...ga4Countries]
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 5);

    const brandQueries    = gscQueries.filter(q => q.brandClass === 'BRAND');
    const nonBrandQueries = gscQueries.filter(q => q.brandClass === 'NON-BRAND');

    return {
      snapshotId:  snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd:   snapshot.periodEnd,
      pulledAt:    snapshot.pulledAt,
      kpis: {
        sessions:    totalSessions,
        keyEvents:   totalKeyEvents,
        clicks:      totalClicks,
        impressions: totalImpressions,
        avgCtr:      +avgCtr.toFixed(4),
        avgPosition: avgPosition != null ? +avgPosition.toFixed(1) : null,
        totalPages:  ga4Pages.length,
        gscPages:    gscPages.length,
      },
      brandVsNonBrand: {
        brandClicks:    brandQueries.reduce((s, q) => s + q.clicks, 0),
        nonBrandClicks: nonBrandQueries.reduce((s, q) => s + q.clicks, 0),
      },
      topCountries,
      topEvents: [...ga4Events].sort((a, b) => b.eventCount - a.eventCount).slice(0, 10),
    };
  });
}
