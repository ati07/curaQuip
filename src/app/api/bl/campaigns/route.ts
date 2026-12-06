import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    const campaigns = await prisma.bLCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { prospects: true } },
      },
    });
    return campaigns;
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
