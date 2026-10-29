/**
 * Server-only Razorpay helpers. Talks to the Razorpay REST API directly (Basic
 * auth) so no extra dependency is needed, and verifies payment / webhook
 * signatures with Node crypto.
 *
 * Keys live in server env vars only and are never sent to the browser, except
 * the publishable `key_id` which Razorpay Checkout requires client-side (it is
 * not a secret). Raw card details are never seen or stored by this app — the
 * card data is entered inside Razorpay's own hosted Checkout (PRD §31).
 */
import 'server-only';
import crypto from 'crypto';

const RZP_API = 'https://api.razorpay.com/v1';

function getKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('Razorpay keys are not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).');
  }
  return { keyId, keySecret };
}

/** The publishable key id, for handing to Razorpay Checkout on the client. */
export function getPublicKeyId(): string {
  return getKeys().keyId;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
  receipt?: string;
}

/**
 * Create a Razorpay order. `amountPaise` must be an integer (paise), computed
 * server-side from our own persisted order total — never trusted from the client.
 */
export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const { keyId, keySecret } = getKeys();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const res = await fetch(`${RZP_API}/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes,
      payment_capture: 1,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Razorpay order creation failed (${res.status}): ${detail}`);
  }
  return (await res.json()) as RazorpayOrder;
}

export interface RazorpayPaymentLink {
  id: string;
  short_url: string;
  status: string;
}

/**
 * Create a Razorpay Payment Link for an ad-hoc amount (used for repair quotes,
 * which have no cart/order). Razorpay hosts the payment page and — with
 * `notify` enabled — delivers the link to the customer over SMS + email.
 *
 * `amountPaise` must be an integer computed server-side from our own quote,
 * never trusted from the client.
 */
export async function createPaymentLink(params: {
  amountPaise: number;
  description: string;
  referenceId: string;
  customer: { name?: string; email?: string; contact?: string };
  callbackUrl?: string;
  notes?: Record<string, string>;
}): Promise<RazorpayPaymentLink> {
  const { keyId, keySecret } = getKeys();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const res = await fetch(`${RZP_API}/payment_links`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      description: params.description,
      reference_id: params.referenceId,
      customer: params.customer,
      notify: { sms: true, email: true },
      reminder_enable: true,
      ...(params.callbackUrl ? { callback_url: params.callbackUrl, callback_method: 'get' } : {}),
      notes: params.notes,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Razorpay payment link creation failed (${res.status}): ${detail}`);
  }
  return (await res.json()) as RazorpayPaymentLink;
}

/**
 * Verify the signature returned by Razorpay Checkout after a successful payment.
 * signature === HMAC_SHA256(`${orderId}|${paymentId}`, key_secret).
 */
export function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = getKeys();
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');
  return timingSafeEqualHex(expected, params.signature);
}

/**
 * Verify a Razorpay webhook payload against the raw request body.
 * signature === HMAC_SHA256(rawBody, webhook_secret).
 */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeEqualHex(expected, signature);
}

/** Constant-time compare of two hex strings; false on any length mismatch. */
function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
