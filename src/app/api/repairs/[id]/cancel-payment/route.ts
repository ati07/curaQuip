import { NextResponse } from 'next/server';
import { repairRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repair = await repairRepo.getById(id);
  if (!repair) return NextResponse.json({ error: 'Repair not found.' }, { status: 404 });
  if (repair.repairPaymentStatus === 'Paid') {
    return NextResponse.json({ error: 'Cannot cancel a paid repair.' }, { status: 409 });
  }

  const updated = await repairRepo.markPaymentCancelled(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_CANCELLED',
    source: 'dashboard',
    actorName: session?.name,
    message: `Repair ${repair.ticketNumber} payment cancelled`,
    metadata: { repairId: id, ticketNumber: repair.ticketNumber },
  });

  return NextResponse.json({ repair: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repair = await repairRepo.getById(id);
  if (!repair) return NextResponse.json({ error: 'Repair not found.' }, { status: 404 });

  const updated = await repairRepo.resetPaymentToPending(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_RESET',
    source: 'dashboard',
    actorName: session?.name,
    message: `Repair ${repair.ticketNumber} payment reset to Pending`,
    metadata: { repairId: id, ticketNumber: repair.ticketNumber },
  });

  return NextResponse.json({ repair: updated });
}
