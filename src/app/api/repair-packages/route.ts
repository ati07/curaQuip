import { repairRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => repairRepo.getPackages());
}
