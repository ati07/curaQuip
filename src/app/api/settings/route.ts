import { settingsRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => settingsRepo.get());
}

export async function PATCH(req: Request) {
  return handle(async () => settingsRepo.update(await req.json()));
}
