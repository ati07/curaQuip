import { rentalRepo } from '@/lib/repositories';
import { handle, created, ok } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/rentals — requires a session (enforced in proxy). ADMIN/STAFF see
 * all rentals; a customer sees only their own (matched by email).
 */
export async function GET() {
  return handle(async () => {
    const session = await getSession();
    if (!session) return ok([]);
    if (session.role === 'ADMIN' || session.role === 'STAFF') return ok(await rentalRepo.getAll());
    return ok(await rentalRepo.getByEmail(session.email ?? ''));
  });
}

export async function POST(req: Request) {
  return handle(async () => created(await rentalRepo.create(await req.json())));
}
