import { repairRepo } from '@/lib/repositories';
import { handle, badRequest, notFound, ok } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

/**
 * GET /api/repairs/track?ticket=REP-2026-4821 — public ticket tracker.
 * Returns a PII-trimmed status view for a single ticket (no name/phone/email/
 * address). This is intentionally public so guests who booked a repair can
 * track it; the bulk /api/repairs list stays behind auth.
 */
export async function GET(req: Request) {
  const ticket = new URL(req.url).searchParams.get('ticket')?.trim();
  if (!ticket) return badRequest('A ticket number is required.');
  return handle(async () => {
    const info = await repairRepo.getTrackingByTicket(ticket);
    return info ? ok(info) : notFound('Ticket not found');
  });
}
