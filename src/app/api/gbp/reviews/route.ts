import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    const logs = await prisma.gBPReviewLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return logs;
  });
}
