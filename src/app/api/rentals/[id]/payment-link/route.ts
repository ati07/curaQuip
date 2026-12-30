import { NextResponse } from 'next/server';
import { rentalRepo } from '@/lib/repositories';
import { createPaymentLink } from '@/lib/razorpay';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/email';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/rentals/[id]/payment-link
 *
 * Creates a Razorpay Payment Link for a rental. The admin must pass
 * { amountRupees } in the body — there is no automatic amount for rentals
 * (admin decides whether to collect monthly rent, security deposit, etc.).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limit = rateLimit(`rental-plink:${clientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await params;
  const rental = await rentalRepo.getById(id);
  if (!rental) {
    return NextResponse.json({ error: 'Rental not found.' }, { status: 404 });
  }

  if (rental.rentalPaymentStatus === 'Paid') {
    return NextResponse.json({ error: 'This rental is already paid.' }, { status: 409 });
  }

  // If a link already exists and hasn't been paid/cancelled, return it instead of creating a duplicate.
  // Razorpay enforces reference_id uniqueness globally — re-posting the same id causes a 400.
  if (rental.rentalPaymentStatus === 'Link Sent' && rental.paymentLinkUrl) {
    return NextResponse.json({ shortUrl: rental.paymentLinkUrl, status: 'created', reused: true });
  }

  const body = await req.json().catch(() => ({}));
  const amountRupees = Number(body.amountRupees ?? 0);
  const amountPaise = Math.round(amountRupees * 100);

  if (amountPaise <= 0) {
    return NextResponse.json(
      { error: 'Enter an amount before generating the payment link.' },
      { status: 400 }
    );
  }

  // Append a timestamp so regenerations never collide with Razorpay's uniqueness constraint.
  const referenceId = `${rental.rentalId}-${Date.now()}`;

  // Razorpay rejects contacts with spaces or hidden Unicode chars (e.g. copied from WhatsApp).
  // Strip everything non-digit, keep last 10 digits (or 12 if +91 country code present).
  const rawPhone = (rental.customerPhone ?? '').replace(/\D/g, '');
  const cleanPhone = rawPhone.startsWith('91') && rawPhone.length === 12 ? rawPhone : rawPhone.slice(-10);
  const cleanEmail = rental.customerEmail?.trim() || undefined;

  if (!cleanPhone || cleanPhone.length < 8) {
    return NextResponse.json(
      { error: `Customer phone "${rental.customerPhone}" is invalid — please update it to a valid 10-digit mobile number before generating a payment link.` },
      { status: 400 }
    );
  }

  try {
    const link = await createPaymentLink({
      amountPaise,
      description: `Rental ${rental.rentalId} — ${rental.productName}`,
      referenceId,
      customer: {
        name: rental.customerName,
        email: cleanEmail,
        contact: cleanPhone,
      },
      callbackUrl: `${siteUrl()}/account/rentals`,
      notes: { rentalId: rental.id, rentalNumber: rental.rentalId, kind: 'rental' },
    });

    await rentalRepo.attachPaymentLink(rental.id, {
      linkId: link.id,
      url: link.short_url,
      amount: amountRupees,
    });

    const session = await getSession();
    logActivity({
      event: 'PAYMENT_LINK_GENERATED',
      source: 'dashboard',
      actorName: session?.name,
      message: `Payment link generated for rental ${rental.rentalId} (${rental.productName}) — ₹${amountRupees}`,
      metadata: { rentalId: rental.id, rentalNumber: rental.rentalId, amountRupees, linkId: link.id },
    });

    return NextResponse.json({ shortUrl: link.short_url, status: link.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[rentals/payment-link]', message);
    return NextResponse.json(
      { error: `Could not create the payment link: ${message}` },
      { status: 502 }
    );
  }
}
