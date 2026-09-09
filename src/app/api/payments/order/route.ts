import { NextResponse } from 'next/server';
import { orderRepo } from '@/lib/repositories';
import { createRazorpayOrder, getPublicKeyId } from '@/lib/razorpay';
import { rateLimit, clientIp } from '@/lib/rate-limit';

// Razorpay REST + crypto require the Node.js runtime.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/order — creates a Razorpay order for one of our existing
 * (Pending) orders. The amount is read from our persisted order, never from the
 * client, so it cannot be tampered with. Returns the data Razorpay Checkout
 * needs on the client (including the non-secret publishable key id).
 */
export async function POST(req: Request) {
  const limit = rateLimit(`pay-order:${clientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  let body: { orderId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId : '';
  if (!orderId) {
    return NextResponse.json({ error: 'orderId is required.' }, { status: 400 });
  }

  const order = await orderRepo.getById(orderId);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (String(order.paymentStatus).toLowerCase() === 'paid') {
    return NextResponse.json({ error: 'Order is already paid.' }, { status: 409 });
  }

  const amountRupees = order.total ?? order.totalAmount ?? 0;
  const amountPaise = Math.round(amountRupees * 100);
  if (amountPaise <= 0) {
    return NextResponse.json({ error: 'Order amount is invalid.' }, { status: 400 });
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountPaise,
      receipt: order.orderNumber,
      notes: { orderId: order.id, orderNumber: order.orderNumber, customerId: order.customerId },
    });

    await orderRepo.attachRazorpayOrder(order.id, rzpOrder.id);

    return NextResponse.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: getPublicKeyId(),
      orderNumber: order.orderNumber,
      prefill: {
        name: order.customerName,
        email: order.customerEmail,
        contact: order.customerPhone,
      },
    });
  } catch (err) {
    console.error('[payments/order]', err);
    return NextResponse.json(
      { error: 'Could not initiate payment. Please try again.' },
      { status: 502 }
    );
  }
}
