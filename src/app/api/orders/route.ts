import { orderRepo } from '@/lib/repositories';
import { handle, created, ok } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/orders — requires a session (enforced in proxy). ADMIN/STAFF see
 * all orders; a customer sees only their own (matched by email).
 */
export async function GET() {
  return handle(async () => {
    const session = await getSession();
    if (!session) return ok([]);
    if (session.role === 'ADMIN' || session.role === 'STAFF') return ok(await orderRepo.getAll());
    // Never query by empty string — that would match walk-in records with no email.
    const { email, phone } = session;
    if (email) return ok(await orderRepo.getByEmail(email));
    if (phone) return ok(await orderRepo.getByPhone(phone));
    return ok([]);
  });
}

export async function POST(req: Request) {
  return handle(async () => created(await orderRepo.create(await req.json())));
}
