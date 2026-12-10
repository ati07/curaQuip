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
          { businessName:  { contains: q, mode: 'insensitive' as const } },
          { contactEmail:  { contains: q, mode: 'insensitive' as const } },
          { phone:         { contains: q } },
          { city:          { contains: q, mode: 'insensitive' as const } },
        ],
      } : {}),
    };

    const [campaign, prospects, prospectTotal, statusGroups, sentEmailCount] = await Promise.all([
      prisma.dealerCampaign.findUnique({
        where: { id },
        include: { _count: { select: { prospects: true } } },
      }),
      prisma.dealerProspect.findMany({
        where: prospectWhere,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          emails: { orderBy: { createdAt: 'asc' } },
          _count: { select: { referrals: true } },
        },
      }),
      prisma.dealerProspect.count({ where: prospectWhere }),
      prisma.dealerProspect.groupBy({
        by: ['status'],
        where: { campaignId: id },
        _count: { _all: true },
      }),
      prisma.dealerEmail.count({
        where: {
          sentAt:    { not: null },
          type:      'outreach',
          prospect:  { campaignId: id },
        },
      }),
    ]);

    if (!campaign) return notFound('Campaign not found');

    const _statusCounts = Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all]));

    return { ...campaign, prospects, _prospectTotal: prospectTotal, _statusCounts, _sentEmailCount: sentEmailCount };
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const body = await req.json() as {
      name?: string;
      status?: string;
      language?: string;
    };
    const campaign = await prisma.dealerCampaign.update({
      where: { id },
      data: {
        ...(body.name ? { name: body.name.trim() } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.language ? { language: body.language } : {}),
      },
    });
    return campaign;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    await prisma.dealerCampaign.delete({ where: { id } });
    return { ok: true };
  });
}
