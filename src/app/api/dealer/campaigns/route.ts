import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    const campaigns = await prisma.dealerCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { prospects: true } } },
    });
    return campaigns;
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json() as {
      name?: string;
      city?: string;
      productCategory?: string;
      language?: string;
    };

    if (!body.name?.trim()) return badRequest('name is required');
    if (!body.city?.trim()) return badRequest('city is required');
    if (!body.productCategory?.trim()) return badRequest('productCategory is required');

    const VALID_CITIES = ['mumbai', 'pune', 'lucknow'];
    const VALID_CATEGORIES = ['oxygen_concentrator', 'cpap_bipap', 'nebulizer', 'all'];

    if (!VALID_CITIES.includes(body.city)) return badRequest(`city must be one of: ${VALID_CITIES.join(', ')}`);
    if (!VALID_CATEGORIES.includes(body.productCategory)) return badRequest(`productCategory must be one of: ${VALID_CATEGORIES.join(', ')}`);

    const campaign = await prisma.dealerCampaign.create({
      data: {
        name: body.name.trim(),
        city: body.city,
        productCategory: body.productCategory,
        language: body.language ?? 'english',
      },
    });

    return campaign;
  });
}
