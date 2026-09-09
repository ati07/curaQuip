import { orderRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => orderRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => created(await orderRepo.create(await req.json())));
}
