import { followUpRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return handle(async () => {
    const { phone, ...updates } = await req.json();
    if (!phone) return Response.json({ error: 'phone required' }, { status: 400 });
    return followUpRepo.upsertByPhone(phone, updates);
  });
}
