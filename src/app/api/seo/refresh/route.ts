import { handle } from '@/lib/api-helpers';
import { getSeoConfig } from '@/lib/seo/seo-settings';
import { collectGa4 } from '@/lib/seo/ga4-collector';
import { collectGsc } from '@/lib/seo/gsc-collector';
import { buildReport } from '@/lib/seo/report-builder';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST() {
  return handle(async () => {
    const cfg = await getSeoConfig();
    const [ga4, gsc] = await Promise.all([collectGa4(cfg), collectGsc(cfg)]);
    const report = buildReport(ga4, gsc);

    const snapshot = await prisma.seoSnapshot.create({
      data: {
        periodStart: new Date(cfg.reportStart),
        periodEnd:   new Date(cfg.reportEnd),
        meta: {
          sectionRules: cfg.sectionRules,
          brandTerms:   cfg.brandTerms,
          leadEvents:   cfg.leadEvents,
          normalizeCase: cfg.normalizeCase,
        } as never,
        ga4Pages:    { createMany: { skipDuplicates: true, data: ga4.pages.map(p => ({
          path: p.path, section: p.section,
          sessions: p.sessions, engagedSessions: p.engagedSessions,
          addToCarts: p.addToCarts, keyEvents: p.keyEvents,
          engagementRate: p.engagementRate,
        })) } },
        ga4Events:   { createMany: { skipDuplicates: true, data: ga4.events.map(e => ({
          eventName: e.eventName, eventCount: e.eventCount,
        })) } },
        ga4Countries: { createMany: { skipDuplicates: true, data: ga4.countries.map(c => ({
          country: c.country, sessions: c.sessions, keyEvents: c.keyEvents,
        })) } },
        gscPages:    { createMany: { skipDuplicates: true, data: gsc.pages.map(p => ({
          path: p.path, section: p.section,
          clicks: p.clicks, impressions: p.impressions,
          ctr: p.ctr, position: p.position,
        })) } },
        gscQueries:  { createMany: { skipDuplicates: true, data: gsc.queries.map(q => ({
          path: q.path, query: q.query,
          clicks: q.clicks, impressions: q.impressions,
          ctr: q.ctr, position: q.position,
          brandClass: q.brandClass,
        })) } },
      },
    });

    return {
      snapshotId:  snapshot.id,
      periodStart: snapshot.periodStart,
      periodEnd:   snapshot.periodEnd,
      ga4Pages:    ga4.pages.length,
      gscPages:    gsc.pages.length,
      gscQueries:  gsc.queries.length,
      sections:    report.sections.length,
    };
  });
}
