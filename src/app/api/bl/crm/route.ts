import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () =>
    prisma.bLProspect.findMany({
      include: {
        campaign: { select: { id: true, name: true, keyword: true, goal: true } },
        emails: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    })
  );
}
