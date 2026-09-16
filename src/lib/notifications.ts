/**
 * Server-only notification fan-out for order lifecycle events. Kept separate
 * from the data layer so the repositories stay pure DB access. Every channel is
 * wrapped in its own try/catch: a notification failure must never break the
 * payment/settlement flow that triggered it.
 *
 * Channels currently implemented:
 *   1. Email the store's support inbox with the full order (admin alert).
 *   2. Email the customer a receipt.
 *
 * Planned (see docs/PROGRESS.md): in-app admin feed, WhatsApp/SMS.
 */
import 'server-only';
import { prisma } from '@/lib/prisma';
import { sendEmail, orderPaidAdminEmail, orderReceiptEmail } from '@/lib/email';
import type { Order, SiteSettings } from '@/types';

/** Read the store's support email without importing the repository layer
 * (avoids a circular import, since repositories call into this module). */
async function supportEmail(): Promise<string | null> {
  try {
    const row = await prisma.settings.findUnique({ where: { id: 'site' } });
    const settings = row?.data as unknown as SiteSettings | undefined;
    return settings?.supportEmail?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Fire all order-paid notifications. Safe to call from inside markPaid — it is
 * only reached once per order because of the idempotency guard there. Awaited so
 * serverless functions don't get torn down mid-send, but wrapped so a provider
 * outage can't roll back the payment.
 */
export async function notifyOrderPaid(order: Order): Promise<void> {
  const total = order.total ?? order.totalAmount ?? 0;

  // 0. In-app admin feed row (drives the console bell). Prisma direct to avoid a
  // circular import with the repository layer that calls this module.
  try {
    await prisma.notification.create({
      data: {
        type: 'ORDER_PAID',
        title: `New paid order — ₹${Number(total).toLocaleString('en-IN')}`,
        body: `${order.orderNumber} · ${order.customerName || order.customerEmail || 'Customer'}`,
        link: '/admin/orders',
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          total,
          customerName: order.customerName ?? null,
        },
      },
    });
  } catch (err) {
    console.error(`[notify] In-app notification failed for ${order.orderNumber}:`, err);
  }

  // 1. Admin alert.
  try {
    const to = await supportEmail();
    if (to) {
      const { subject, html, text } = orderPaidAdminEmail(order);
      await sendEmail({ to, subject, html, text });
    } else {
      console.warn(`[notify] No supportEmail configured — admin order alert skipped for ${order.orderNumber}`);
    }
  } catch (err) {
    console.error(`[notify] Admin order email failed for ${order.orderNumber}:`, err);
  }

  // 2. Customer receipt.
  try {
    if (order.customerEmail) {
      const { subject, html, text } = orderReceiptEmail(order);
      await sendEmail({ to: order.customerEmail, subject, html, text });
    }
  } catch (err) {
    console.error(`[notify] Customer receipt email failed for ${order.orderNumber}:`, err);
  }
}
