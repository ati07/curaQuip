import { callbackRequestRepo } from '@/lib/repositories';
import { handle, created, badRequest } from '@/lib/api-helpers';
import { notifyCallbackRequest } from '@/lib/notifications';
import { logActivity } from '@/lib/activity-log';
import { getGeoFromRequest } from '@/lib/geo';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => callbackRequestRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json();
    const name = body.name?.trim();
    const mobile = body.mobile?.trim();
    const productInterest = body.productInterest?.trim() || undefined;

    if (!name) return badRequest('Name is required');
    if (!mobile || !/^\d{10}$/.test(mobile)) return badRequest('Valid 10-digit mobile number is required');

    const geo = getGeoFromRequest(req);
    const cbr = await callbackRequestRepo.create({ name, mobile, productInterest });

    // Fan out: in-app bell + admin email + WhatsApp (gated by CALLMEBOT env vars).
    // Awaited so the serverless function doesn't get torn down before the notification fires.
    await notifyCallbackRequest(cbr).catch((e) => console.error('[callback] notify:', e));

    logActivity({
      event: 'CALLBACK_REQUEST',
      source: 'website',
      message: `${name} requested a callback${productInterest ? ` — ${productInterest}` : ''}`,
      metadata: { id: cbr.id, mobile, productInterest: productInterest ?? null, ...geo },
    });

    return created(cbr);
  });
}
