import { productRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => productRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => created(await productRepo.create(await req.json())));
}
