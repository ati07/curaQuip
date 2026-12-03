import { followUpRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => followUpRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json();
    return created(await followUpRepo.create(body));
  });
}
