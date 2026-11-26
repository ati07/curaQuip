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
import {
  sendEmail,
  orderPaidAdminEmail,
  orderReceiptEmail,
  repairBookedAdminEmail,
  repairBookedCustomerEmail,
  repairPaidAdminEmail,
  repairReceiptEmail,
  callbackRequestAdminEmail,
} from '@/lib/email';
import { sendAdminWhatsApp, sendWhatsAppTemplate } from '@/lib/whatsapp';
import type { Order, RepairRequest, CallbackRequest, SiteSettings } from '@/types';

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
 * Returns the full list of admin email recipients: the DB supportEmail (from
 * Site Settings) plus any addresses in ADMIN_NOTIFY_EMAILS (comma-separated
 * env var). Duplicates are removed. Returns null when the list is empty.
 */
async function adminNotifyEmails(): Promise<string[] | null> {
  const primary = await supportEmail();
  const extra = (process.env.ADMIN_NOTIFY_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  const all = [...new Set([...(primary ? [primary] : []), ...extra])];
  return all.length > 0 ? all : null;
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
    const to = await adminNotifyEmails();
    if (to) {
      const { subject, html, text } = orderPaidAdminEmail(order);
      await sendEmail({ to, subject, html, text });
    } else {
      console.warn(`[notify] No admin emails configured — admin order alert skipped for ${order.orderNumber}`);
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

  // 3. Admin WhatsApp alert.
  try {
    await sendAdminWhatsApp(
      `💰 Paid order ${order.orderNumber}\n` +
        `₹${Number(total).toLocaleString('en-IN')}\n` +
        `${order.customerName || order.customerEmail || 'Customer'}`,
    );
  } catch (err) {
    console.error(`[notify] Admin order WhatsApp failed for ${order.orderNumber}:`, err);
  }

  // 4. Customer WhatsApp — order_confirmation template.
  //    Template body: Hi {{1}}, your order *{{2}}* is confirmed. Total: ₹{{3}}. View at zimedcare.com/account/orders
  try {
    if (order.customerPhone) {
      await sendWhatsAppTemplate(order.customerPhone, 'order_confirmation', [
        order.customerName || 'there',
        order.orderNumber,
        Number(total).toLocaleString('en-IN'),
      ]);
    }
  } catch (err) {
    console.error(`[notify] Customer order WhatsApp failed for ${order.orderNumber}:`, err);
  }
}

/**
 * Fire all repair-booking notifications. Called from repairRepo.create right
 * after the ticket is persisted — so the admin learns about a new request the
 * moment it is booked, not only once a payment link is paid. Mirrors
 * notifyRepairPaid: every channel is isolated so a notification outage can
 * never fail the booking that triggered it.
 */
export async function notifyRepairBooked(repair: RepairRequest): Promise<void> {
  // 0. In-app admin feed row (drives the console bell).
  try {
    await prisma.notification.create({
      data: {
        type: 'REPAIR_BOOKED',
        title: `New repair request — ${repair.equipmentType}`,
        body: `${repair.ticketNumber} · ${repair.customerName || repair.customerEmail || 'Customer'}`,
        link: '/admin/repairs',
        data: {
          repairId: repair.id,
          ticketNumber: repair.ticketNumber,
          equipmentType: repair.equipmentType,
          customerName: repair.customerName ?? null,
        },
      },
    });
  } catch (err) {
    console.error(`[notify] In-app notification failed for ${repair.ticketNumber}:`, err);
  }

  // 1. Admin alert.
  try {
    const to = await adminNotifyEmails();
    if (to) {
      const { subject, html, text } = repairBookedAdminEmail(repair);
      await sendEmail({ to, subject, html, text });
    } else {
      console.warn(`[notify] No admin emails configured — admin repair-booking alert skipped for ${repair.ticketNumber}`);
    }
  } catch (err) {
    console.error(`[notify] Admin repair-booking email failed for ${repair.ticketNumber}:`, err);
  }

  // 2. Customer acknowledgement.
  try {
    if (repair.customerEmail) {
      const { subject, html, text } = repairBookedCustomerEmail(repair);
      await sendEmail({ to: repair.customerEmail, subject, html, text });
    }
  } catch (err) {
    console.error(`[notify] Customer repair-booking email failed for ${repair.ticketNumber}:`, err);
  }

  // 3. Admin WhatsApp alert.
  try {
    await sendAdminWhatsApp(
      `🔧 New repair request ${repair.ticketNumber}\n` +
        `${repair.equipmentType}${repair.brand ? ` · ${repair.brand}` : ''}\n` +
        `${repair.customerName || repair.customerEmail || 'Customer'}` +
        `${repair.customerPhone ? ` · ${repair.customerPhone}` : ''}`,
    );
  } catch (err) {
    console.error(`[notify] Admin repair-booking WhatsApp failed for ${repair.ticketNumber}:`, err);
  }

  // 4. Customer WhatsApp — repair_booked template.
  //    Template body: Hi {{1}}, your repair request *{{2}}* has been received for {{3}}. We'll contact you shortly to schedule. - Zimedcare
  try {
    if (repair.customerPhone) {
      await sendWhatsAppTemplate(repair.customerPhone, 'repair_booked', [
        repair.customerName || 'there',
        repair.ticketNumber,
        repair.equipmentType,
      ]);
    }
  } catch (err) {
    console.error(`[notify] Customer repair-booking WhatsApp failed for ${repair.ticketNumber}:`, err);
  }
}

/**
 * Fire all callback-request notifications. Called from the POST /api/callback-requests
 * route right after the record is persisted. Every channel is isolated.
 */
export async function notifyCallbackRequest(cbr: CallbackRequest): Promise<void> {
  // 0. In-app admin bell row.
  try {
    await prisma.notification.create({
      data: {
        type: 'CALLBACK_REQUEST',
        title: `Callback request — ${cbr.name}`,
        body: `${cbr.mobile}${cbr.productInterest ? ` · ${cbr.productInterest}` : ''}`,
        link: '/admin/callback-requests',
        data: { callbackId: cbr.id, name: cbr.name, mobile: cbr.mobile },
      },
    });
  } catch (err) {
    console.error(`[notify] In-app notification failed for callback ${cbr.id}:`, err);
  }

  // 1. Admin email.
  try {
    const to = await adminNotifyEmails();
    if (to) {
      const { subject, html, text } = callbackRequestAdminEmail(cbr);
      await sendEmail({ to, subject, html, text });
    } else {
      console.warn(`[notify] No admin emails configured — callback request alert skipped for ${cbr.id}`);
    }
  } catch (err) {
    console.error(`[notify] Admin callback email failed for ${cbr.id}:`, err);
  }

  // 2. Admin WhatsApp alert.
  try {
    await sendAdminWhatsApp(
      `📞 Callback request\n${cbr.name} · ${cbr.mobile}` +
        (cbr.productInterest ? `\nInterest: ${cbr.productInterest}` : ''),
    );
  } catch (err) {
    console.error(`[notify] Admin callback WhatsApp failed for ${cbr.id}:`, err);
  }
}

/**
 * Fire all repair-paid notifications. Mirrors notifyOrderPaid — safe to call
 * from inside markRepairPaid (reached once per repair thanks to the idempotency
 * guard there). Every channel is isolated so a provider outage can't roll back
 * an already-settled payment.
 */
export async function notifyRepairPaid(repair: RepairRequest): Promise<void> {
  const amount = repair.paymentAmount ?? repair.finalCost ?? repair.estimatedCost ?? 0;

  // 0. In-app admin feed row (drives the console bell).
  try {
    await prisma.notification.create({
      data: {
        type: 'REPAIR_PAID',
        title: `Repair paid — ₹${Number(amount).toLocaleString('en-IN')}`,
        body: `${repair.ticketNumber} · ${repair.customerName || repair.customerEmail || 'Customer'}`,
        link: '/admin/repairs',
        data: {
          repairId: repair.id,
          ticketNumber: repair.ticketNumber,
          amount,
          customerName: repair.customerName ?? null,
        },
      },
    });
  } catch (err) {
    console.error(`[notify] In-app notification failed for ${repair.ticketNumber}:`, err);
  }

  // 1. Admin alert.
  try {
    const to = await adminNotifyEmails();
    if (to) {
      const { subject, html, text } = repairPaidAdminEmail(repair);
      await sendEmail({ to, subject, html, text });
    } else {
      console.warn(`[notify] No admin emails configured — admin repair alert skipped for ${repair.ticketNumber}`);
    }
  } catch (err) {
    console.error(`[notify] Admin repair email failed for ${repair.ticketNumber}:`, err);
  }

  // 2. Customer receipt.
  try {
    if (repair.customerEmail) {
      const { subject, html, text } = repairReceiptEmail(repair);
      await sendEmail({ to: repair.customerEmail, subject, html, text });
    }
  } catch (err) {
    console.error(`[notify] Customer repair receipt failed for ${repair.ticketNumber}:`, err);
  }

  // 3. Admin WhatsApp alert.
  try {
    await sendAdminWhatsApp(
      `💰 Repair paid ${repair.ticketNumber}\n` +
        `₹${Number(amount).toLocaleString('en-IN')}\n` +
        `${repair.customerName || repair.customerEmail || 'Customer'}`,
    );
  } catch (err) {
    console.error(`[notify] Admin repair-paid WhatsApp failed for ${repair.ticketNumber}:`, err);
  }

  // 4. Customer WhatsApp — repair_paid template.
  //    Template body: Hi {{1}}, payment of ₹{{2}} confirmed for repair *{{3}}*. Thank you for choosing Zimedcare!
  try {
    if (repair.customerPhone) {
      await sendWhatsAppTemplate(repair.customerPhone, 'repair_paid', [
        repair.customerName || 'there',
        Number(amount).toLocaleString('en-IN'),
        repair.ticketNumber,
      ]);
    }
  } catch (err) {
    console.error(`[notify] Customer repair-paid WhatsApp failed for ${repair.ticketNumber}:`, err);
  }
}
