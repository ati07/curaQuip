/**
 * Server-only transactional email via the Hostinger Mail API.
 * In development without credentials, the message is logged to the
 * server console so auth flows work end-to-end without a provider.
 */
import 'server-only';
import type { Order, RepairRequest, CallbackRequest } from '@/types';

const HOSTINGER_API = 'https://api.mail.hostinger.com/api/v1/mailboxes';

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

/** The public site origin used to build absolute links in emails. */
export function siteUrl(): string {
  // Prefer the explicitly-configured public URL. Fall back to the Vercel-provided
  // production domain so links never point at localhost when NEXT_PUBLIC_SITE_URL
  // is missing in production. Localhost is the last resort (local dev).
  const explicit = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zimedcare.com';
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const base = explicit || (vercel ? `https://${vercel}` : 'http://localhost:3000');
  return base.replace(/\/$/, '');
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput): Promise<void> {
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const displayName = process.env.OUTREACH_FROM_NAME || 'Zimedcare';

  if (!token || !mailboxId) {
    // Dev fallback — surface the message (and any embedded link) in the logs.
    console.warn(
      `[email] HOSTINGER_SMTP_PASSWORD or HOSTINGER_MAILBOX_ID not set — email not sent.\n  to: ${to}\n  subject: ${subject}\n  ${text ?? html}`
    );
    return;
  }

  const recipients = Array.isArray(to) ? to : [to];

  const res = await fetch(`${HOSTINGER_API}/${mailboxId}/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ to: recipients, displayName, subject, html, text }),
  });

  if (res.status === 204) return;

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Email send failed (${res.status}): ${detail}`);
  }
}

// ---------- Templates ----------

function shell(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;padding:32px 24px;">
      <div style="margin-bottom:24px;"><img src="${siteUrl()}/logo.png" alt="Zimedcare Medical Systems" height="40" style="height:40px;width:auto;display:block;" /></div>
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px 24px;color:#334155;font-size:14px;line-height:1.6;">
        <h1 style="font-size:18px;color:#0f172a;margin:0 0 12px;">${title}</h1>
        ${body}
      </div>
      <div style="color:#94a3b8;font-size:11px;margin-top:20px;text-align:center;">Zimedcare Medical Systems • Buy · Rental · Repair</div>
    </div>
  </body></html>`;
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px;margin:16px 0;">${label}</a>`;
}

export function verificationEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const subject = 'Verify your Zimedcare email address';
  const html = shell(
    'Confirm your email',
    `<p>Hi ${name || 'there'},</p>
     <p>Thanks for creating a Zimedcare account. Please confirm this email address to secure your account.</p>
     ${button(link, 'Verify email address')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`
  );
  const text = `Verify your Zimedcare email address: ${link} (expires in 24 hours)`;
  return { subject, html, text };
}

export function staffInviteEmail(
  name: string,
  link: string,
  role: string
): { subject: string; html: string; text: string } {
  const roleLabel = role === 'ADMIN' ? 'Administrator' : 'Staff';
  const subject = 'You have been invited to the Zimedcare console';
  const html = shell(
    'Set up your account',
    `<p>Hi ${name || 'there'},</p>
     <p>An administrator has created a Zimedcare console account for you with <b>${roleLabel}</b> access. Choose a password to activate your account and sign in.</p>
     ${button(link, 'Set your password')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 7 days. If you weren't expecting this invitation, you can ignore this email.</p>`
  );
  const text = `You've been invited to the Zimedcare console (${roleLabel}). Set your password: ${link} (expires in 7 days)`;
  return { subject, html, text };
}

export function passwordResetEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const subject = 'Reset your Zimedcare password';
  const html = shell(
    'Reset your password',
    `<p>Hi ${name || 'there'},</p>
     <p>We received a request to reset your Zimedcare password. Click below to choose a new one.</p>
     ${button(link, 'Reset password')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email — your password won't change.</p>`
  );
  const text = `Reset your Zimedcare password: ${link} (expires in 1 hour)`;
  return { subject, html, text };
}

// ---------- Order emails ----------

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** HTML rows for the line items of an order. */
function itemRows(order: Order): string {
  return (order.items || [])
    .map((it) => {
      const label =
        it.orderType === 'rent'
          ? `${it.productName}${it.rentalDuration ? ` · ${it.rentalDuration}` : ''} <span style="color:#0d9488;">(Rental)</span>`
          : it.productName;
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${label}<br><span style="color:#94a3b8;font-size:12px;">Qty ${it.quantity} × ${inr(it.unitPrice)}</span></td>
        <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;text-align:right;white-space:nowrap;">${inr(it.totalPrice)}</td>
      </tr>`;
    })
    .join('');
}

/** Summary block (subtotal → total) shared by both order emails. */
function totalsBlock(order: Order): string {
  const row = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;color:${bold ? '#0f172a' : '#64748b'};${bold ? 'font-weight:800;' : ''}">${label}</td>
     <td style="padding:4px 0;text-align:right;color:${bold ? '#0f172a' : '#334155'};${bold ? 'font-weight:800;' : ''}">${value}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px;">
    ${row('Subtotal', inr(order.subtotal))}
    ${order.discount ? row('Discount', `− ${inr(order.discount)}`) : ''}
    ${order.tax ? row('Tax', inr(order.tax)) : ''}
    ${row('Total paid', inr(order.total ?? order.totalAmount ?? 0), true)}
  </table>`;
}

function addressBlock(order: Order): string {
  const a = order.shippingAddress;
  if (!a) return '';
  const parts = [
    a.fullName,
    a.addressLine1,
    a.addressLine2,
    [a.city, a.state].filter(Boolean).join(', '),
    a.postalCode,
  ]
    .filter(Boolean)
    .join('<br>');
  return `<p style="margin:16px 0 4px;font-weight:700;color:#0f172a;">Delivery address</p>
    <p style="margin:0;color:#334155;">${parts}</p>`;
}

/** Sent to the store's support inbox when an order's payment is captured. */
export function orderPaidAdminEmail(order: Order): { subject: string; html: string; text: string } {
  const total = inr(order.total ?? order.totalAmount ?? 0);
  const subject = `New paid order ${order.orderNumber} — ${total}`;
  const adminLink = `${siteUrl()}/admin/orders`;
  const html = shell(
    `New paid order — ${total}`,
    `<p>A payment has been captured and verified. Order details:</p>
     <table style="width:100%;border-collapse:collapse;font-size:14px;">
       <tr><td style="padding:2px 0;color:#64748b;">Order</td><td style="padding:2px 0;text-align:right;font-weight:700;">${order.orderNumber}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Customer</td><td style="padding:2px 0;text-align:right;">${order.customerName || '—'}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Email</td><td style="padding:2px 0;text-align:right;">${order.customerEmail || '—'}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Phone</td><td style="padding:2px 0;text-align:right;">${order.customerPhone || '—'}</td></tr>
       ${order.razorpayPaymentId ? `<tr><td style="padding:2px 0;color:#64748b;">Payment ID</td><td style="padding:2px 0;text-align:right;">${order.razorpayPaymentId}</td></tr>` : ''}
     </table>
     <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
     <table style="width:100%;border-collapse:collapse;font-size:14px;">${itemRows(order)}</table>
     ${totalsBlock(order)}
     ${addressBlock(order)}
     ${button(adminLink, 'Open in admin console')}`
  );
  const text = `New paid order ${order.orderNumber} (${total}) from ${order.customerName || order.customerEmail}. Manage: ${adminLink}`;
  return { subject, html, text };
}

/** Sent to the customer as a receipt once their payment is captured. */
export function orderReceiptEmail(order: Order): { subject: string; html: string; text: string } {
  const total = inr(order.total ?? order.totalAmount ?? 0);
  const subject = `Your Zimedcare order ${order.orderNumber} is confirmed`;
  const trackLink = `${siteUrl()}/account`;
  const html = shell(
    'Payment received — order confirmed',
    `<p>Hi ${order.customerName || 'there'},</p>
     <p>Thanks for your order. We've received your payment of <b>${total}</b> and your order <b>${order.orderNumber}</b> is now confirmed.</p>
     <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
     <table style="width:100%;border-collapse:collapse;font-size:14px;">${itemRows(order)}</table>
     ${totalsBlock(order)}
     ${addressBlock(order)}
     ${button(trackLink, 'View your orders')}
     <p style="font-size:12px;color:#64748b;">Need help? Just reply to this email and our team will assist you.</p>`
  );
  const text = `Your Zimedcare order ${order.orderNumber} is confirmed. Total paid: ${total}. Track it at ${trackLink}`;
  return { subject, html, text };
}

// ---------- Repair booking emails ----------

/** Ticket detail block shown on the booking emails (no payment fields yet). */
function repairBookingDetails(repair: RepairRequest): string {
  const row = (label: string, value?: string) =>
    value
      ? `<tr><td style="padding:2px 0;color:#64748b;">${label}</td><td style="padding:2px 0;text-align:right;">${value}</td></tr>`
      : '';
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;">
    ${row('Ticket', repair.ticketNumber)}
    ${row('Equipment', `${repair.equipmentType}${repair.brand ? ` · ${repair.brand}` : ''}`)}
    ${row('Model / serial', repair.modelOrSerial)}
    ${row('Service', repair.serviceType)}
    ${row('Priority', repair.priority)}
    ${row('City', repair.city)}
  </table>`;
}

/** Sent to the store's support inbox the moment a repair ticket is booked. */
export function repairBookedAdminEmail(repair: RepairRequest): { subject: string; html: string; text: string } {
  const subject = `New repair request ${repair.ticketNumber} — ${repair.equipmentType}`;
  const adminLink = `${siteUrl()}/admin/repairs`;
  const html = shell(
    'New repair request booked',
    `<p>A customer has booked a repair request. Ticket details:</p>
     ${repairBookingDetails(repair)}
     <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
     <table style="width:100%;border-collapse:collapse;font-size:14px;">
       <tr><td style="padding:2px 0;color:#64748b;">Customer</td><td style="padding:2px 0;text-align:right;">${repair.customerName || '—'}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Phone</td><td style="padding:2px 0;text-align:right;">${repair.customerPhone || '—'}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Email</td><td style="padding:2px 0;text-align:right;">${repair.customerEmail || '—'}</td></tr>
     </table>
     ${repair.issueDescription ? `<p style="margin:16px 0 4px;font-weight:700;color:#0f172a;">Reported issue</p><p style="margin:0;color:#334155;white-space:pre-wrap;">${repair.issueDescription}</p>` : ''}
     ${button(adminLink, 'Open in admin console')}`
  );
  const text = `New repair request ${repair.ticketNumber} (${repair.equipmentType}) from ${repair.customerName || repair.customerEmail}. Manage: ${adminLink}`;
  return { subject, html, text };
}

/** Sent to the customer to acknowledge their repair booking was received. */
export function repairBookedCustomerEmail(repair: RepairRequest): { subject: string; html: string; text: string } {
  const subject = `We've received your repair request ${repair.ticketNumber}`;
  const trackLink = `${siteUrl()}/account`;
  const html = shell(
    'Repair request received',
    `<p>Hi ${repair.customerName || 'there'},</p>
     <p>Thanks for booking a repair with Zimedcare. Your request <b>${repair.ticketNumber}</b> has been received and our team will review it and get back to you with next steps.</p>
     <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
     ${repairBookingDetails(repair)}
     ${button(trackLink, 'Track your repair')}
     <p style="font-size:12px;color:#64748b;">Need help? Just reply to this email and our team will assist you.</p>`
  );
  const text = `We've received your repair request ${repair.ticketNumber} (${repair.equipmentType}). Track it at ${trackLink}`;
  return { subject, html, text };
}

// ---------- Repair payment emails ----------

/** Shared ticket summary block for both repair emails. */
function repairSummary(repair: RepairRequest): string {
  const row = (label: string, value: string) =>
    value
      ? `<tr><td style="padding:2px 0;color:#64748b;">${label}</td><td style="padding:2px 0;text-align:right;">${value}</td></tr>`
      : '';
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;">
    ${row('Ticket', repair.ticketNumber)}
    ${row('Equipment', `${repair.equipmentType}${repair.brand ? ` · ${repair.brand}` : ''}`)}
    ${row('Service', repair.serviceType)}
    ${row('Amount', inr(repair.paymentAmount ?? repair.finalCost ?? repair.estimatedCost ?? 0))}
  </table>`;
}

/** Sent to the store's support inbox when a repair's payment link is paid. */
export function repairPaidAdminEmail(repair: RepairRequest): { subject: string; html: string; text: string } {
  const amount = inr(repair.paymentAmount ?? repair.finalCost ?? repair.estimatedCost ?? 0);
  const subject = `Repair ${repair.ticketNumber} paid — ${amount}`;
  const adminLink = `${siteUrl()}/admin/repairs`;
  const html = shell(
    `Repair payment received — ${amount}`,
    `<p>A repair payment link has been paid. Ticket details:</p>
     ${repairSummary(repair)}
     <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px;">
       <tr><td style="padding:2px 0;color:#64748b;">Customer</td><td style="padding:2px 0;text-align:right;">${repair.customerName || '—'}</td></tr>
       <tr><td style="padding:2px 0;color:#64748b;">Phone</td><td style="padding:2px 0;text-align:right;">${repair.customerPhone || '—'}</td></tr>
       ${repair.razorpayRepairPaymentId ? `<tr><td style="padding:2px 0;color:#64748b;">Payment ID</td><td style="padding:2px 0;text-align:right;">${repair.razorpayRepairPaymentId}</td></tr>` : ''}
     </table>
     ${button(adminLink, 'Open in admin console')}`
  );
  const text = `Repair ${repair.ticketNumber} paid (${amount}) by ${repair.customerName || repair.customerEmail}. Manage: ${adminLink}`;
  return { subject, html, text };
}

/** Sent to the store's support inbox when a callback request is submitted via the popup. */
export function callbackRequestAdminEmail(cbr: CallbackRequest): { subject: string; html: string; text: string } {
  const subject = `New callback request — ${cbr.name}`;
  const adminLink = `${siteUrl()}/admin/callback-requests`;
  const interestRow = cbr.productInterest
    ? `<tr><td style="padding:2px 0;color:#64748b;">Interest</td><td style="padding:2px 0;text-align:right;">${cbr.productInterest}</td></tr>`
    : '';
  const html = shell(
    'New callback request',
    `<p>A visitor has requested a callback from your website.</p>
     <table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0;">
       <tr><td style="padding:4px 0;color:#64748b;">Name</td><td style="padding:4px 0;text-align:right;font-weight:700;color:#0f172a;">${cbr.name}</td></tr>
       <tr><td style="padding:4px 0;color:#64748b;">Mobile</td><td style="padding:4px 0;text-align:right;font-weight:700;color:#0f172a;">${cbr.mobile}</td></tr>
       ${interestRow}
     </table>
     ${button(adminLink, 'View in admin console')}`
  );
  const text = `New callback request from ${cbr.name} (${cbr.mobile})${cbr.productInterest ? `, interested in: ${cbr.productInterest}` : ''}. Manage: ${adminLink}`;
  return { subject, html, text };
}

/** Sent to the customer as a receipt once their repair payment link is paid. */
export function repairReceiptEmail(repair: RepairRequest): { subject: string; html: string; text: string } {
  const amount = inr(repair.paymentAmount ?? repair.finalCost ?? repair.estimatedCost ?? 0);
  const subject = `Payment received for repair ${repair.ticketNumber}`;
  const trackLink = `${siteUrl()}/account`;
  const html = shell(
    'Repair payment received',
    `<p>Hi ${repair.customerName || 'there'},</p>
     <p>We've received your payment of <b>${amount}</b> for repair ticket <b>${repair.ticketNumber}</b>. Thank you.</p>
     <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
     ${repairSummary(repair)}
     ${button(trackLink, 'View your repairs')}
     <p style="font-size:12px;color:#64748b;">Need help? Just reply to this email and our team will assist you.</p>`
  );
  const text = `Payment of ${amount} received for repair ${repair.ticketNumber}. View it at ${trackLink}`;
  return { subject, html, text };
}
