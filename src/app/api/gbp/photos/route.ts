import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    return prisma.gBPPhoto.findMany({ orderBy: { uploadedAt: 'desc' } });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const { url, caption } = body;
    if (!url || typeof url !== 'string') return badRequest('url is required');

    return prisma.gBPPhoto.create({
      data: {
        id: `gbp-photo-${Date.now()}`,
        url,
        caption: caption ? String(caption).slice(0, 200) : null,
      },
    });
  });
}
