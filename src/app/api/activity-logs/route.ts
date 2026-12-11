import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';
import { logActivity } from '@/lib/activity-log';
import { getGeoFromRequest } from '@/lib/geo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const source = searchParams.get('source') || undefined;
    const event = searchParams.get('event') || undefined;
    const limit = Math.min(Number(searchParams.get('limit') || 200), 500);

    const rows = await prisma.activityLog.findMany({
      where: {
        ...(source ? { source } : {}),
        ...(event ? { event } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return rows;
  });
}

// Public POST — accepts WHATSAPP_CLICK and CALL_CLICK from the website (browser-side events).
export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const source = String(body.source || 'unknown').slice(0, 100);
    const page = body.page ? String(body.page).slice(0, 200) : undefined;
    const event = body.event === 'CALL_CLICK' ? 'CALL_CLICK' : 'WHATSAPP_CLICK';
    if (!source) return badRequest('source is required');

    const geo = getGeoFromRequest(req);
    logActivity({
      event,
      source: 'website',
      message: event === 'CALL_CLICK'
        ? `Call Now clicked — ${source}${page ? ` (${page})` : ''}`
        : `WhatsApp clicked — ${source}${page ? ` (${page})` : ''}`,
      metadata: { source, page: page ?? null, ...geo },
    });

    return { ok: true };
  });
}
