import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.bLCampaign.findUnique({
      where: { id },
      include: {
        prospects: {
          orderBy: { createdAt: 'desc' },
          include: { emails: { orderBy: { createdAt: 'desc' } } },
        },
      },
    });
    if (!campaign) return notFound('Campaign not found');
    return campaign;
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
