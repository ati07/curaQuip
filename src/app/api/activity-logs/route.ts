import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const source = searchParams.get('source') || undefined;
    const event = searchParams.get('event') || undefined;
    const limit = Math.min(Number(searchParams.get('limit') || 200), 500);

    const rows = await prisma.activityLog.findMany({
      where: {
        ...(source ? { source } : {}),
        ...(event ? { event } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return rows;
  });
}
