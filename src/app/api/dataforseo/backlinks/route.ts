import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface BacklinksRequest {
  domain: string;
  confirmed: boolean;
  limit?: number;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: BacklinksRequest = await req.json();
    if (!body.domain) return badRequest('domain is required');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost');

    // Run summary (accurate totals) + backlinks list in parallel
    const [summaryResult, blResult] = await Promise.all([
      dfsPost('backlinks/summary/live', [{ target: body.domain }]),
      dfsPost('backlinks/backlinks/live', [{ target: body.domain, limit: body.limit ?? 1000 }]),
    ]);

    // Summary gives accurate referring_domains / total backlinks counts
    const sumRow = summaryResult.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
    const blTotal        = sumRow?.['backlinks']         != null ? Number(sumRow['backlinks'])         : 0;
    const refDomains     = sumRow?.['referring_domains'] != null ? Number(sumRow['referring_domains']) : 0;
    const domainRankSum  = sumRow?.['rank']              != null ? Number(sumRow['rank'])              : null;
    const spamScore      = sumRow?.['backlinks_spam_score'] != null ? Number(sumRow['backlinks_spam_score']) : null;

    // Backlinks list: result[0] is a wrapper { total_count, items_count, items[] }
    const wrapper  = blResult.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
    const items    = (wrapper?.['items'] ?? []) as Array<Record<string, unknown>>;

    let dfCount = 0, nfCount = 0;
    const rowData: Array<{
      referringDomain: string; anchor: string | null;
      backlinkCount: number; dofollow: boolean; domainRank: number | null;
    }> = [];

    for (const r of items) {
      const df = r['dofollow'] !== false;
      if (df) dfCount++; else nfCount++;
      const urlFrom = String(r['url_from'] ?? '');
      let refDomain = urlFrom;
      try { refDomain = new URL(urlFrom).hostname; } catch {}
      rowData.push({
        referringDomain: refDomain,
        anchor:          r['anchor'] != null ? String(r['anchor']) : null,
        backlinkCount:   1,
        dofollow:        df,
        domainRank:      r['domain_from_rank'] != null ? Number(r['domain_from_rank']) : null,
      });
    }

    const snap = await prisma.seoBacklinkSnapshot.create({
      data: {
        domain:           body.domain,
        referringDomains: refDomains,
        backlinksTotal:   blTotal,
        dofollow:         dfCount,
        nofollow:         nfCount,
        data:             { summary: sumRow, backlinksReturned: items.length } as never,
      },
    });

    if (rowData.length > 0) {
      await prisma.seoBacklinkRow.createMany({
        data: rowData.map(r => ({ ...r, snapshotId: snap.id })),
      });
    }

    return {
      snapshotId:       snap.id,
      domain:           body.domain,
      backlinksTotal:   blTotal,
      referringDomains: refDomains,
      domainRank:       domainRankSum,
      spamScore,
      dofollow:         dfCount,
      nofollow:         nfCount,
      backlinksReturned: items.length,
    };
  });
}

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const domain     = searchParams.get('domain');
    const snapshotId = searchParams.get('snapshotId');

    if (snapshotId) {
      return prisma.seoBacklinkRow.findMany({
        where: { snapshotId },
        orderBy: { domainRank: 'desc' },
        take: 500,
      });
    }

    return prisma.seoBacklinkSnapshot.findMany({
      where:   domain ? { domain } : undefined,
      orderBy: { ranAt: 'desc' },
      take:    20,
      include: { _count: { select: { rows: true } } },
    });
  });
}
