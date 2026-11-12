import { marqueeRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => marqueeRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => created(await marqueeRepo.save(await req.json())));
}
