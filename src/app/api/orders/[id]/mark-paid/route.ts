import { NextResponse } from 'next/server';
import { orderRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await orderRepo.getById(id);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (String(order.paymentStatus).toLowerCase() === 'paid') {
    return NextResponse.json({ error: 'Order is already paid.' }, { status: 409 });
  }

  const body = await req.json().catch(() => ({}));
  const method = String(body.method || 'Cash');
  const amount = Number(body.amount ?? order.totalAmount ?? order.total ?? 0);
  const cashCollectedBy = body.cashCollectedBy ? String(body.cashCollectedBy) : undefined;
  if (amount <= 0) return NextResponse.json({ error: 'Amount must be greater than zero.' }, { status: 400 });

  const updated = await orderRepo.markPaidManual(id, { method, amount, cashCollectedBy });
  if (!updated) return NextResponse.json({ error: 'Failed to update.' }, { status: 500 });

  const session = await getSession();
  logActivity({
    event: 'PAYMENT_COLLECTED',
    source: 'dashboard',
    actorName: session?.name,
    message: `Order ${order.orderNumber} marked paid — ₹${amount} via ${method}`,
    metadata: { orderId: id, orderNumber: order.orderNumber, amount, method },
  });

  return NextResponse.json(updated);
}
