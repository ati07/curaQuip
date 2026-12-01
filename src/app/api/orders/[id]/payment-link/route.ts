import { NextResponse } from 'next/server';
import { orderRepo } from '@/lib/repositories';
import { createPaymentLink } from '@/lib/razorpay';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/email';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/orders/[id]/payment-link
 *
 * Creates a Razorpay Payment Link for an order. Admin may optionally pass
 * { amountRupees } in the body to override the order total (e.g. partial
 * payment / custom amount). If omitted, the order's `total` is used.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limit = rateLimit(`order-plink:${clientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await params;
  const order = await orderRepo.getById(id);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (order.paymentLinkStatus === 'Paid') {
    return NextResponse.json({ error: 'This order is already paid.' }, { status: 409 });
  }

  let amountRupees: number;
  try {
    const body = await req.json().catch(() => ({}));
    amountRupees =
      body.amountRupees !== undefined ? Number(body.amountRupees) : (order.total ?? order.totalAmount ?? 0);
  } catch {
    amountRupees = order.total ?? order.totalAmount ?? 0;
  }

  const amountPaise = Math.round(amountRupees * 100);
  if (amountPaise <= 0) {
    return NextResponse.json({ error: 'Amount must be greater than zero.' }, { status: 400 });
  }

  try {
    const link = await createPaymentLink({
      amountPaise,
      description: `Order ${order.orderNumber}`,
      referenceId: order.orderNumber,
      customer: {
        name: order.customerName,
        email: order.customerEmail,
        contact: order.customerPhone,
      },
      callbackUrl: `${siteUrl()}/account/orders/${order.id}`,
      notes: { orderId: order.id, orderNumber: order.orderNumber, kind: 'order' },
    });

    await orderRepo.attachPaymentLink(order.id, {
      linkId: link.id,
      url: link.short_url,
      amount: amountRupees,
    });

    const session = await getSession();
    logActivity({
      event: 'PAYMENT_LINK_GENERATED',
      source: 'dashboard',
      actorName: session?.name,
      message: `Payment link generated for order ${order.orderNumber} — ₹${amountRupees}`,
      metadata: { orderId: order.id, orderNumber: order.orderNumber, amountRupees, linkId: link.id },
    });

    return NextResponse.json({ shortUrl: link.short_url, status: link.status });
  } catch (err) {
    console.error('[orders/payment-link]', err);
    return NextResponse.json(
      { error: 'Could not create the payment link. Please try again.' },
      { status: 502 }
    );
  }
}
