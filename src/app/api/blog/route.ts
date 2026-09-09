import { blogRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => blogRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => created(await blogRepo.create(await req.json())));
}
