import { handle } from '@/lib/api-helpers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const endpoint = searchParams.get('endpoint');
    const take     = Math.min(parseInt(searchParams.get('limit') ?? '50', 10), 200);

    return prisma.seoApiCostLog.findMany({
      where:   endpoint ? { endpoint } : undefined,
      orderBy: { calledAt: 'desc' },
      take,
      select: {
        id: true, endpoint: true, costUsd: true, status: true, message: true, calledAt: true,
      },
    });
  });
}
