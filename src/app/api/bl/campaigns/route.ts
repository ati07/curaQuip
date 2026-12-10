import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    const [campaigns, statusGroups, emailGroups] = await Promise.all([
      prisma.bLCampaign.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { prospects: true } } },
      }),
      prisma.bLProspect.groupBy({
        by: ['campaignId', 'status'],
        _count: { id: true },
      }),
      prisma.bLProspect.groupBy({
        by: ['campaignId'],
        where: { contactEmail: { not: null } },
        _count: { id: true },
      }),
    ]);

    const statusMap: Record<string, Record<string, number>> = {};
    for (const g of statusGroups) {
      if (!statusMap[g.campaignId]) statusMap[g.campaignId] = {};
      statusMap[g.campaignId][g.status] = g._count.id;
    }
    const emailMap: Record<string, number> = {};
    for (const g of emailGroups) emailMap[g.campaignId] = g._count.id;

    return campaigns.map((c) => ({
      ...c,
      statusCounts: statusMap[c.id] ?? {},
      withEmail: emailMap[c.id] ?? 0,
    }));
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const { name, keyword, goal, template } = body as Record<string, string>;

    if (!name?.trim()) return badRequest('name is required');
    if (!keyword?.trim()) return badRequest('keyword is required');
    if (!['guest_post', 'link_insert', 'resource_page', 'broken_link'].includes(goal)) {
      return badRequest('goal must be guest_post | link_insert | resource_page | broken_link');
    }

    const campaign = await prisma.bLCampaign.create({
      data: {
        name: name.trim(),
        keyword: keyword.trim(),
        goal,
        template: template?.trim() || null,
      },
    });
    return campaign;
  });
}
