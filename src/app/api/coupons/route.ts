import { couponRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => couponRepo.getAll());
}

// Create or update: body = { coupon, id? } (mirrors CMSService.saveCoupon).
export async function POST(req: Request) {
  return handle(async () => {
    const { coupon, id } = await req.json();
    return couponRepo.save(coupon, id);
  });
}
