import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({
      where: { id },
      include: {
        prospects: {
          orderBy: { createdAt: 'desc' },
          include: {
            emails: { orderBy: { createdAt: 'asc' } },
            _count: { select: { referrals: true } },
          },
        },
        _count: { select: { prospects: true } },
      },
    });
    if (!campaign) return notFound('Campaign not found');
    return campaign;
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const body = await req.json() as {
      name?: string;
      status?: string;
      language?: string;
    };
    const campaign = await prisma.dealerCampaign.update({
      where: { id },
      data: {
        ...(body.name ? { name: body.name.trim() } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.language ? { language: body.language } : {}),
      },
    });
    return campaign;
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    await prisma.dealerCampaign.delete({ where: { id } });
    return { ok: true };
  });
}
