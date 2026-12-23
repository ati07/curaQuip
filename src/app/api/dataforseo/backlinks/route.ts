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

    const payload = [{
      target:    body.domain,
      limit:     body.limit ?? 1000,
      confirmed: true,
    }];

    const result = await dfsPost('backlinks/backlinks/live', payload);

    const tasks = result.tasks ?? [];
    let blTotal = 0, dfCount = 0, nfCount = 0;
    const domainSet = new Set<string>();
    const rowData: Array<{
      referringDomain: string; anchor: string | null;
      backlinkCount: number; dofollow: boolean; domainRank: number | null;
    }> = [];

    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r = row as Record<string, unknown>;
        const sourceUrl = String(r['url_from'] ?? '');
        let refDomain = sourceUrl;
        try { refDomain = new URL(sourceUrl).hostname; } catch {}
        domainSet.add(refDomain);
        blTotal++;
        const df = Boolean(r['dofollow'] ?? true);
        if (df) dfCount++; else nfCount++;
        rowData.push({
          referringDomain: refDomain,
          anchor:          r['anchor'] != null ? String(r['anchor']) : null,
          backlinkCount:   1,
          dofollow:        df,
          domainRank:      r['domain_from_rank'] != null ? Number(r['domain_from_rank']) : null,
        });
      }
    }

    const snap = await prisma.seoBacklinkSnapshot.create({
      data: {
        domain:           body.domain,
        referringDomains: domainSet.size,
        backlinksTotal:   blTotal,
        dofollow:         dfCount,
        nofollow:         nfCount,
        data:             result as never,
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
      referringDomains: domainSet.size,
      dofollow:         dfCount,
      nofollow:         nfCount,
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
