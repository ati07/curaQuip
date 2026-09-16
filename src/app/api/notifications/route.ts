import { notificationRepo } from '@/lib/repositories';
import { handle, ok, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

/**
 * GET /api/notifications — admin console feed. Access is restricted to
 * ADMIN/STAFF in the proxy. Returns the most recent notifications plus the
 * unread count that drives the bell badge.
 */
export async function GET() {
  return handle(async () => {
    const [items, unread] = await Promise.all([
      notificationRepo.list(30),
      notificationRepo.unreadCount(),
    ]);
    return ok({ items, unread });
  });
}

/**
 * POST /api/notifications — mark notifications read. Body: `{ all: true }` to
 * clear everything, or `{ id }` to mark a single notification read. Restricted
 * to ADMIN/STAFF in the proxy (default mutation rule).
 */
export async function POST(req: Request) {
  return handle(async () => {
    const body = (await req.json().catch(() => ({}))) as { id?: string; all?: boolean };
    if (body.all) {
      const count = await notificationRepo.markAllRead();
      return ok({ updated: count });
    }
    if (body.id) {
      const found = await notificationRepo.markRead(body.id);
      return ok({ updated: found ? 1 : 0 });
    }
    return badRequest('Provide `id` or `all: true`.');
  });
}
