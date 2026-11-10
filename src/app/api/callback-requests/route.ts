import { callbackRequestRepo } from '@/lib/repositories';
import { handle, created, badRequest } from '@/lib/api-helpers';
import { notifyCallbackRequest } from '@/lib/notifications';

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

    const cbr = await callbackRequestRepo.create({ name, mobile, productInterest });

    // Fan out: in-app bell + admin email + WhatsApp (gated by CALLMEBOT env vars).
    notifyCallbackRequest(cbr).catch((e) => console.error('[callback] notify:', e));

    return created(cbr);
  });
}
