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

  const body = await req.json().catch(() => ({}));
  const amountRupees = Number(body.amountRupees ?? 0);
  const amountPaise = Math.round(amountRupees * 100);

  if (amountPaise <= 0) {
    return NextResponse.json(
      { error: 'Enter an amount before generating the payment link.' },
      { status: 400 }
    );
  }

  try {
    const link = await createPaymentLink({
      amountPaise,
      description: `Rental ${rental.rentalId} — ${rental.productName}`,
      referenceId: rental.rentalId,
      customer: {
        name: rental.customerName,
        email: rental.customerEmail,
        contact: rental.customerPhone,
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
    console.error('[rentals/payment-link]', err);
    return NextResponse.json(
      { error: 'Could not create the payment link. Please try again.' },
      { status: 502 }
    );
  }
}
