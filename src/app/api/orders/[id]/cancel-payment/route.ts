import { NextResponse } from 'next/server';
import { orderRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await orderRepo.getById(id);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (String(order.paymentStatus).toLowerCase() === 'paid') {
    return NextResponse.json({ error: 'Cannot cancel a paid order.' }, { status: 409 });
  }

  const updated = await orderRepo.markPaymentCancelled(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_CANCELLED',
    source: 'dashboard',
    actorName: session?.name,
    message: `Order ${order.orderNumber} payment cancelled`,
    metadata: { orderId: id, orderNumber: order.orderNumber },
  });

  return NextResponse.json({ order: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await orderRepo.getById(id);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  const updated = await orderRepo.resetPaymentToPending(id);
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_RESET',
    source: 'dashboard',
    actorName: session?.name,
    message: `Order ${order.orderNumber} payment reset to Pending`,
    metadata: { orderId: id, orderNumber: order.orderNumber },
  });

  return NextResponse.json({ order: updated });
}
