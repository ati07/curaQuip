import { NextResponse } from 'next/server';
import { rentalRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rental = await rentalRepo.getById(id);
  if (!rental) return NextResponse.json({ error: 'Rental not found.' }, { status: 404 });
  if (rental.rentalPaymentStatus === 'Paid') {
    return NextResponse.json({ error: 'Rental is already paid.' }, { status: 409 });
  }

  const body = await req.json().catch(() => ({}));
  const method = String(body.method || 'Cash');
  const amount = Number(body.amount ?? 0);
  const cashCollectedBy = body.cashCollectedBy ? String(body.cashCollectedBy) : undefined;
  if (amount <= 0) return NextResponse.json({ error: 'Amount must be greater than zero.' }, { status: 400 });

  const updated = await rentalRepo.markPaidManual(id, { method, amount, cashCollectedBy });
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_COLLECTED',
    source: 'dashboard',
    actorName: session?.name,
    message: `Rental ${rental.rentalId} marked paid — ₹${amount} via ${method}`,
    metadata: { rentalId: id, rentalNumber: rental.rentalId, amount, method },
  });

  return NextResponse.json(updated);
}
