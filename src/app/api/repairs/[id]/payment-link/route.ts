import { NextResponse } from 'next/server';
import { repairRepo } from '@/lib/repositories';
import { createPaymentLink } from '@/lib/razorpay';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/email';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

// Razorpay REST requires the Node.js runtime.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/repairs/[id]/payment-link — staff-only (enforced by the proxy's
 * default mutation rule; this path is not in the public-POST allowlist).
 *
 * Creates a Razorpay Payment Link for the repair's quoted amount. The amount is
 * read from our persisted quote (finalCost ?? estimatedCost), never from the
 * client, so it cannot be tampered with. Razorpay delivers the link to the
 * customer (SMS + email) and we also return the short URL for staff to share.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const limit = rateLimit(`repair-plink:${clientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const { id } = await params;
  const repair = await repairRepo.getById(id);
  if (!repair) {
    return NextResponse.json({ error: 'Repair request not found.' }, { status: 404 });
  }

  if (repair.repairPaymentStatus === 'Paid') {
    return NextResponse.json({ error: 'This repair is already paid.' }, { status: 409 });
  }

  const amountRupees = repair.finalCost ?? repair.estimatedCost ?? 0;
  const amountPaise = Math.round(amountRupees * 100);
  if (amountPaise <= 0) {
    return NextResponse.json(
      { error: 'Set an estimated or final cost before requesting payment.' },
      { status: 400 }
    );
  }

  const rawPhone = (repair.customerPhone ?? '').replace(/\D/g, '');
  const cleanPhone = rawPhone.startsWith('91') && rawPhone.length === 12 ? rawPhone : rawPhone.slice(-10);
  const cleanEmail = repair.customerEmail?.trim() || undefined;

  if (!cleanPhone || cleanPhone.length < 8) {
    return NextResponse.json(
      { error: `Customer phone "${repair.customerPhone}" is invalid — please update it to a valid 10-digit mobile number before generating a payment link.` },
      { status: 400 }
    );
  }

  try {
    const link = await createPaymentLink({
      amountPaise,
      description: `Repair ${repair.ticketNumber} — ${repair.equipmentType}`,
      referenceId: repair.ticketNumber,
      customer: {
        name: repair.customerName,
        email: cleanEmail,
        contact: cleanPhone,
      },
      callbackUrl: `${siteUrl()}/repair?tab=track&ticket=${encodeURIComponent(repair.ticketNumber)}`,
      notes: { repairId: repair.id, ticketNumber: repair.ticketNumber, kind: 'repair' },
    });

    await repairRepo.attachPaymentLink(repair.id, {
      linkId: link.id,
      url: link.short_url,
      amount: amountRupees,
    });

    const session = await getSession();
    logActivity({
      event: 'PAYMENT_LINK_GENERATED',
      source: 'dashboard',
      actorName: session?.name,
      message: `Payment link generated for repair ${repair.ticketNumber} — ₹${amountRupees}`,
      metadata: { repairId: repair.id, ticketNumber: repair.ticketNumber, amountRupees, linkId: link.id },
    });

    return NextResponse.json({ shortUrl: link.short_url, status: link.status });
  } catch (err) {
    console.error('[repairs/payment-link]', err);
    return NextResponse.json(
      { error: 'Could not create the payment link. Please try again.' },
      { status: 502 }
    );
  }
}
