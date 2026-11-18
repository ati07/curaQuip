/**
 * WhatsApp Cloud API webhook — /api/whatsapp/webhook
 *
 * GET  — Meta's one-time verification handshake. Meta sends hub.verify_token;
 *        we echo back hub.challenge to prove we own the endpoint.
 *
 * POST — Meta delivers message status updates (sent → delivered → read → failed)
 *        and any inbound messages. We log them for now; delivery failures are
 *        surfaced so they appear in Vercel logs.
 *
 * Required env var:
 *   WHATSAPP_VERIFY_TOKEN — any string you choose; must match exactly what
 *                           you enter in the Meta App → WhatsApp → Configuration
 *                           → Webhook → Verify Token field.
 */

import { NextRequest, NextResponse } from 'next/server';

/** GET — webhook verification handshake */
export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const mode      = params.get('hub.mode');
  const token     = params.get('hub.verify_token');
  const challenge = params.get('hub.challenge');

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();

  if (!verifyToken) {
    console.error('[whatsapp/webhook] WHATSAPP_VERIFY_TOKEN is not set');
    return new NextResponse('Server misconfiguration', { status: 500 });
  }

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('[whatsapp/webhook] Webhook verified by Meta');
    return new NextResponse(challenge, { status: 200 });
  }

  console.warn('[whatsapp/webhook] Verification failed — token mismatch');
  return new NextResponse('Forbidden', { status: 403 });
}

/** POST — incoming events from Meta */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse('Bad Request', { status: 400 });
  }

  // Walk the nested payload to find status updates and inbound messages.
  const data = body as {
    entry?: {
      changes?: {
        value?: {
          statuses?: { id: string; status: string; timestamp: string; recipient_id: string }[];
          messages?: { from: string; type: string; text?: { body: string } }[];
        };
      }[];
    }[];
  };

  for (const entry of data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;

      // Delivery status updates (sent / delivered / read / failed).
      for (const s of value?.statuses ?? []) {
        if (s.status === 'failed') {
          console.error(`[whatsapp] Message ${s.id} to ${s.recipient_id} FAILED at ${s.timestamp}`);
        } else {
          console.log(`[whatsapp] Message ${s.id} → ${s.status}`);
        }
      }

      // Inbound messages (customers replying to your business number).
      for (const msg of value?.messages ?? []) {
        console.log(`[whatsapp] Inbound from ${msg.from}: ${msg.text?.body ?? `(${msg.type})`}`);
      }
    }
  }

  // Meta expects a 200 within 20 seconds or it retries.
  return NextResponse.json({ ok: true });
}
