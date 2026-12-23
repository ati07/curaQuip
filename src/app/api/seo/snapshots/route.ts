import { handle } from '@/lib/api-helpers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() =>
    prisma.seoSnapshot.findMany({
      orderBy: { pulledAt: 'desc' },
      select: {
        id: true, periodStart: true, periodEnd: true, pulledAt: true,
        _count: { select: { ga4Pages: true, gscPages: true, gscQueries: true } },
      },
    })
  );
}
