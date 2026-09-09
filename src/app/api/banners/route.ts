import { bannerRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => bannerRepo.getAll());
}

// Create or update: body = { banner, id? } (mirrors CMSService.saveBanner).
export async function POST(req: Request) {
  return handle(async () => {
    const { banner, id } = await req.json();
    return bannerRepo.save(banner, id);
  });
}
