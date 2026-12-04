import { NextResponse } from 'next/server';
import { rentalRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rental = await rentalRepo.getById(id);
  if (!rental) return NextResponse.json({ error: 'Rental not found.' }, { status: 404 });
  if (rental.rentalPaymentStatus === 'Paid') {
    return NextResponse.json({ error: 'Cannot cancel a paid rental.' }, { status: 409 });
  }

  const updated = await rentalRepo.markPaymentCancelled(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_CANCELLED',
    source: 'dashboard',
    actorName: session?.name,
    message: `Rental ${rental.rentalId} payment cancelled`,
    metadata: { rentalId: id, rentalNumber: rental.rentalId },
  });

  return NextResponse.json({ rental: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rental = await rentalRepo.getById(id);
  if (!rental) return NextResponse.json({ error: 'Rental not found.' }, { status: 404 });

  const updated = await rentalRepo.resetPaymentToPending(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_RESET',
    source: 'dashboard',
    actorName: session?.name,
    message: `Rental ${rental.rentalId} payment reset to Pending`,
    metadata: { rentalId: id, rentalNumber: rental.rentalId },
  });

  return NextResponse.json({ rental: updated });
}
