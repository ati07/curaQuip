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
    // Never query by empty string — that would match walk-in records with no email.
    const { email, phone } = session;
    if (email) return ok(await rentalRepo.getByEmail(email));
    if (phone) return ok(await rentalRepo.getByPhone(phone));
    return ok([]);
  });
}

export async function POST(req: Request) {
  return handle(async () => created(await rentalRepo.create(await req.json())));
}
