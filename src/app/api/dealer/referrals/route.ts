import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const dealerId = searchParams.get('dealerId') ?? undefined;
    const status = searchParams.get('status') ?? undefined;

    return prisma.dealerReferral.findMany({
      where: {
        ...(dealerId ? { dealerId } : {}),
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        dealer: { select: { businessName: true, city: true, contactEmail: true, phone: true } },
      },
    });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json() as {
      dealerId?: string;
      customerName?: string;
      phone?: string;
      product?: string;
      jobType?: string;
      notes?: string;
    };

    if (!body.dealerId) return badRequest('dealerId is required');
    if (!body.customerName?.trim()) return badRequest('customerName is required');
    if (!body.product?.trim()) return badRequest('product is required');

    const VALID_PRODUCTS = ['oxygen_concentrator', 'cpap', 'nebulizer', 'other'];
    const VALID_JOB_TYPES = ['repair', 'service', 'rental', 'purchase'];

    if (!VALID_PRODUCTS.includes(body.product)) return badRequest(`product must be one of: ${VALID_PRODUCTS.join(', ')}`);
    if (body.jobType && !VALID_JOB_TYPES.includes(body.jobType)) return badRequest(`jobType must be one of: ${VALID_JOB_TYPES.join(', ')}`);

    // Mark dealer as partner if not already
    await prisma.dealerProspect.updateMany({
      where: { id: body.dealerId, isPartner: false },
      data: { isPartner: true, partnerSince: new Date(), status: 'partner' },
    });

    const referral = await prisma.dealerReferral.create({
      data: {
        dealerId: body.dealerId,
        customerName: body.customerName.trim(),
        phone: body.phone?.trim() || null,
        product: body.product,
        jobType: body.jobType ?? 'repair',
        notes: body.notes?.trim() || null,
      },
      include: {
        dealer: { select: { businessName: true } },
      },
    });

    return referral;
  });
}
