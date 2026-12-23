import { handle, badRequest } from '@/lib/api-helpers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() =>
    prisma.seoCompetitor.findMany({ orderBy: { addedAt: 'desc' } })
  );
}

export async function POST(req: Request) {
  return handle(async () => {
    const { domain, label } = await req.json();
    if (!domain) return badRequest('domain is required');
    return prisma.seoCompetitor.upsert({
      where: { domain },
      create: { domain, label: label ?? null },
      update: { label: label ?? null },
    });
  });
}
