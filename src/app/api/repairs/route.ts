import { repairRepo } from '@/lib/repositories';
import { handle, created, ok, unauthorized } from '@/lib/api-helpers';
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
    // Never query by empty string — that would match walk-in records with no email.
    const { email, phone } = session;
    if (email) return ok(await repairRepo.getByEmail(email));
    if (phone) return ok(await repairRepo.getByPhone(phone));
    return ok([]);
  });
}

/**
 * POST /api/repairs — book a repair ticket. Requires a session: guests must
 * sign in first (the booking form enforces this too, but the API is the real
 * gate). For a logged-in customer we bind customerEmail to the session so the
 * ticket always surfaces in their account dashboard (tickets are owner-scoped
 * by email), regardless of what the form sends. ADMIN/STAFF may book on behalf
 * of any customer, so their payload email is left untouched.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const session = await getSession();
    if (!session) return unauthorized('Sign in to book a repair request');
    const body = await req.json();
    if (session.role !== 'ADMIN' && session.role !== 'STAFF') {
      body.customerEmail = session.email ?? '';
    }
    return created(await repairRepo.create(body));
  });
}
