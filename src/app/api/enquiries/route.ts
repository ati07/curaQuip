import { enquiryRepo } from '@/lib/repositories';
import { handle, created } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => enquiryRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => created(await enquiryRepo.create(await req.json())));
}
