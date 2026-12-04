import { NextResponse } from 'next/server';
import { orderRepo, rentalRepo, repairRepo } from '@/lib/repositories';
import { verifyWebhookSignature } from '@/lib/razorpay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/webhook — Razorpay server-to-server notifications. This is
 * the authoritative source of truth for payment state: it fires even if the
 * customer closes the browser before the client verify call runs.
 *
 * The raw body must be read verbatim (not re-serialized) so the HMAC matches.
 * Configure the same secret in the Razorpay dashboard and RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get('x-razorpay-signature');

  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
      order?: { entity?: { id?: string } };
      payment_link?: { entity?: { id?: string } };
    };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const type = event.event;
  const payment = event.payload?.payment?.entity;
  const paymentLinkId = event.payload?.payment_link?.entity?.id;
  // A payment-link settlement carries a payment_link entity; a storefront-order
  // settlement carries an order id on the payment (or the order entity).
  const razorpayOrderId = paymentLinkId
    ? undefined
    : payment?.order_id || event.payload?.order?.entity?.id;

  // Always ack a validly-signed event so Razorpay stops retrying; act only on
  // the events we care about. Unknown / unmatched events are acknowledged too.
  try {
    if (paymentLinkId) {
      // Try repair → rental → order when a payment link settles.
      const repair = await repairRepo.getByPaymentLinkId(paymentLinkId);
      if (repair) {
        if (type === 'payment_link.paid') {
          await repairRepo.markRepairPaid(repair.id, {
            razorpayPaymentId: payment?.id,
            expectedLinkId: paymentLinkId,
          });
        }
      } else {
        const rental = await rentalRepo.getByPaymentLinkId(paymentLinkId);
        if (rental) {
          if (type === 'payment_link.paid') {
            await rentalRepo.markRentalPaid(rental.id, {
              razorpayPaymentId: payment?.id,
              expectedLinkId: paymentLinkId,
            });
          }
        } else {
          const order = await orderRepo.getByPaymentLinkId(paymentLinkId);
          if (order) {
            if (type === 'payment_link.paid' && payment?.id) {
              await orderRepo.markPaid(order.id, {
                razorpayPaymentId: payment.id,
                expectedRazorpayOrderId: undefined,
              });
            }
          } else {
            console.warn('[payments/webhook] no local entity for payment link', paymentLinkId);
          }
        }
      }
    } else if (razorpayOrderId) {
      const order = await orderRepo.getByRazorpayOrderId(razorpayOrderId);
      if (order) {
        if ((type === 'payment.captured' || type === 'order.paid') && payment?.id) {
          await orderRepo.markPaid(order.id, {
            razorpayPaymentId: payment.id,
            expectedRazorpayOrderId: razorpayOrderId,
          });
        } else if (type === 'payment.failed') {
          await orderRepo.markPaymentFailed(order.id);
        }
      } else {
        console.warn('[payments/webhook] no local order for razorpay order', razorpayOrderId);
      }
    }
  } catch (err) {
    console.error('[payments/webhook] processing error', err);
    // Still 200 below — a 5xx would make Razorpay retry; we've logged it.
  }

  return NextResponse.json({ received: true });
}
