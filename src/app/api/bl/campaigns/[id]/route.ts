import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const url      = new URL(req.url);
    const page     = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get('pageSize') ?? '50', 10)));
    const status   = url.searchParams.get('status') ?? undefined;
    const q        = url.searchParams.get('q')?.trim() || undefined;

    const prospectWhere = {
      campaignId: id,
      ...(status ? { status } : {}),
      ...(q ? {
        OR: [
          { domain:        { contains: q, mode: 'insensitive' as const } },
          { title:         { contains: q, mode: 'insensitive' as const } },
          { contactEmail:  { contains: q, mode: 'insensitive' as const } },
        ],
      } : {}),
    };

    const [campaign, prospects, prospectTotal, statusGroups, sentEmailCount, openedEmailCount, unscrapedCount] = await Promise.all([
      prisma.bLCampaign.findUnique({ where: { id } }),
      prisma.bLProspect.findMany({
        where: prospectWhere,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { emails: { orderBy: { createdAt: 'desc' } } },
      }),
      prisma.bLProspect.count({ where: prospectWhere }),
      prisma.bLProspect.groupBy({
        by: ['status'],
        where: { campaignId: id },
        _count: { _all: true },
      }),
      prisma.bLEmail.count({
        where: {
          sentAt:   { not: null },
          type:     { not: 'check_failed' },
          prospect: { campaignId: id },
        },
      }),
      prisma.bLEmail.count({
        where: {
          openedAt: { not: null },
          prospect: { campaignId: id },
        },
      }),
      // Prospects not yet scraped (scraper only processes these)
      prisma.bLProspect.count({
        where: { campaignId: id, status: 'discovered', siteContent: null },
      }),
    ]);

    if (!campaign) return notFound('Campaign not found');

    const _statusCounts = Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all]));

    return {
      ...campaign,
      prospects,
      _prospectTotal:    prospectTotal,
      _statusCounts,
      _sentEmailCount:   sentEmailCount,
      _openedEmailCount: openedEmailCount,
      _unscrapedCount:   unscrapedCount,
    };
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { name, keyword, goal, template, status } = body as Record<string, string>;

    const data: Record<string, unknown> = {};
    if (name?.trim()) data.name = name.trim();
    if (keyword?.trim()) data.keyword = keyword.trim();
    if (['guest_post', 'link_insert', 'resource_page', 'broken_link'].includes(goal)) data.goal = goal;
    if (['active', 'paused', 'completed'].includes(status)) data.status = status;
    if (typeof template === 'string') data.template = template.trim() || null;

    const campaign = await prisma.bLCampaign.update({ where: { id }, data });
    return campaign;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    await prisma.bLCampaign.delete({ where: { id } });
    return { ok: true };
  });
}
