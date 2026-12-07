import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const task = searchParams.get('task') ?? undefined;
    const onlyErrors = searchParams.get('errors') === '1';
    const cursor = searchParams.get('cursor') ?? undefined;
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '60', 10), 200);

    const logs = await prisma.cronLog.findMany({
      where: {
        ...(task ? { task } : {}),
        ...(onlyErrors ? { status: 'error' } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, task: true, status: true, message: true, createdAt: true },
    });

    const hasMore = logs.length > limit;
    const items = hasMore ? logs.slice(0, limit) : logs;

    return {
      logs: items,
      nextCursor: hasMore ? items[items.length - 1].id : null,
      total: await prisma.cronLog.count({
        where: {
          ...(task ? { task } : {}),
          ...(onlyErrors ? { status: 'error' } : {}),
        },
      }),
    };
  });
}
