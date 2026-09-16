import { repairRepo } from '@/lib/repositories';
import { handle, created, ok } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/repairs — requires a session (enforced in proxy). ADMIN/STAFF see
 * every request; a customer sees only the tickets booked under their email.
 * Guests track individual tickets via /api/repairs/track instead.
 */
export async function GET() {
  return handle(async () => {
    const session = await getSession();
    if (!session) return ok([]);
    if (session.role === 'ADMIN' || session.role === 'STAFF') return ok(await repairRepo.getAll());
    return ok(await repairRepo.getByEmail(session.email));
  });
}

export async function POST(req: Request) {
  return handle(async () => created(await repairRepo.create(await req.json())));
}
