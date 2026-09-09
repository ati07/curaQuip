import { NextResponse } from 'next/server';
import { orderRepo } from '@/lib/repositories';
import { verifyPaymentSignature } from '@/lib/razorpay';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/verify — called by the client after Razorpay Checkout
 * succeeds. Verifies the signature server-side and, only if valid, settles the
 * order as Paid. The webhook is the authoritative backstop; this makes the
 * success path instant for the user.
 */
export async function POST(req: Request) {
  const limit = rateLimit(`pay-verify:${clientIp(req)}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  let body: {
    orderId?: unknown;
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId : '';
  const razorpayOrderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id : '';
  const razorpayPaymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id : '';
  const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature : '';

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !signature) {
    return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
  }

  const valid = verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature });
  if (!valid) {
    return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
  }

  const updated = await orderRepo.markPaid(orderId, {
    razorpayPaymentId,
    expectedRazorpayOrderId: razorpayOrderId,
  });
  if (!updated) {
    return NextResponse.json({ error: 'Order could not be settled.' }, { status: 409 });
  }

  return NextResponse.json({
    success: true,
    orderId: updated.id,
    paymentStatus: updated.paymentStatus,
    status: updated.status,
  });
}
