import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { getPeriodRange, revenueWherePaid, toISTString, filterActive, type Rec } from '@/lib/reports';

export const dynamic = 'force-dynamic';

function str(v: unknown): string {
  return v == null ? '' : String(v);
}

function num(v: unknown): number {
  return Number(v) || 0;
}

export async function GET(req: Request) {
  try {
    const url    = new URL(req.url);
    const period = url.searchParams.get('period') ?? 'monthly';
    const anchor = url.searchParams.get('anchor') ?? new Date().toISOString().slice(0, 10);
    const start_ = url.searchParams.get('start') ?? undefined;
    const end_   = url.searchParams.get('end') ?? undefined;

    const { start, end, prevStart, prevEnd, label, prevLabel } =
      getPeriodRange(period, { anchor, start: start_, end: end_ });

    const baseWhere = (s: Date, e: Date) => ({
      createdAt: { gte: s, lte: e },
      isDeleted: false,
      isMockData: false,
    });

    const [orders, rentals, repairs, prevOrders, prevRentals, prevRepairs] = await Promise.all([
      prisma.order.findMany({ where: baseWhere(start, end), select: { createdAt: true, status: true, data: true } }),
      prisma.rental.findMany({ where: { createdAt: { gte: start, lte: end }, isDeleted: false, isMockData: false }, select: { createdAt: true, status: true, data: true } }),
      prisma.repairRequest.findMany({ where: baseWhere(start, end), select: { createdAt: true, status: true, data: true } }),
      prisma.order.findMany({ where: baseWhere(prevStart, prevEnd), select: { data: true } }),
      prisma.rental.findMany({ where: { createdAt: { gte: prevStart, lte: prevEnd }, isDeleted: false, isMockData: false }, select: { data: true } }),
      prisma.repairRequest.findMany({ where: baseWhere(prevStart, prevEnd), select: { data: true } }),
    ]);

    // Normalize: older orders store `total` instead of `totalAmount`
    const od   = orders.map((o)    => { const d = o.data as Rec; return { ...d, totalAmount: d.totalAmount ?? d.total } as Rec; });
    const pod  = prevOrders.map((o) => { const d = o.data as Rec; return { ...d, totalAmount: d.totalAmount ?? d.total } as Rec; });
    const rd   = rentals.map((r) => r.data as Rec);
    const prd  = prevRentals.map((r) => r.data as Rec);
    // Normalize repairs: fall back to finalCost / estimatedCost when paymentAmount is absent
    const repd  = repairs.map((r)     => { const d = r.data as Rec; return { ...d, paymentAmount: d.paymentAmount ?? d.finalCost ?? d.estimatedCost } as Rec; });
    const prepd = prevRepairs.map((r) => { const d = r.data as Rec; return { ...d, paymentAmount: d.paymentAmount ?? d.finalCost ?? d.estimatedCost } as Rec; });

    const salesRev  = revenueWherePaid(filterActive(od),    'paymentStatus',       'totalAmount');
    const rentRev   = revenueWherePaid(filterActive(rd),    'rentalPaymentStatus', 'totalAmount');
    const repRev    = revenueWherePaid(filterActive(repd),  'repairPaymentStatus', 'paymentAmount');
    const pSalesRev = revenueWherePaid(filterActive(pod),   'paymentStatus',       'totalAmount');
    const pRentRev  = revenueWherePaid(filterActive(prd),   'rentalPaymentStatus', 'totalAmount');
    const pRepRev   = revenueWherePaid(filterActive(prepd), 'repairPaymentStatus', 'paymentAmount');

    const wb = XLSX.utils.book_new();

    // ── Sheet 1: Summary ──────────────────────────────────────────────────────
    const summaryRows: (string | number)[][] = [
      ['Zimedcare Business Report'],
      [''],
      ['Period', label],
      ['Previous Period', prevLabel],
      ['Generated', toISTString(new Date())],
      [''],
      ['Metric', `${label} (Current)`, `${prevLabel} (Previous)`, 'Change'],
      ['Total Revenue (₹)', salesRev + rentRev + repRev, pSalesRev + pRentRev + pRepRev, 0],
      ['Sales Revenue (₹)', salesRev, pSalesRev, 0],
      ['Rentals Revenue (₹)', rentRev, pRentRev, 0],
      ['Repairs Revenue (₹)', repRev, pRepRev, 0],
      ['Order Count', orders.length, prevOrders.length, 0],
      ['Rental Count', rentals.length, prevRentals.length, 0],
      ['Repair Count', repairs.length, prevRepairs.length, 0],
    ];
    // Fill Change column (rows 7–13)
    for (let i = 7; i <= 13; i++) {
      const curr = summaryRows[i][1] as number;
      const prev = summaryRows[i][2] as number;
      (summaryRows[i] as (string | number)[])[3] = prev === 0 ? '—' : `${((curr - prev) / prev * 100).toFixed(1)}%`;
    }
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 22 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    // ── Sheet 2: Sales ────────────────────────────────────────────────────────
    const salesHeader = [
      'Date (IST)', 'Order Number', 'Customer Name', 'Customer Phone', 'Customer Email',
      'City', 'Order Status', 'Payment Status', 'Payment Method',
      'Subtotal (₹)', 'Discount (₹)', 'Total Amount (₹)', 'Items',
    ];
    const salesData = orders.map((o) => {
      const d = o.data as Rec;
      const ship = (d.shippingAddress as Rec | undefined) ?? {};
      const items = (d.items as { productName?: string; quantity?: number; unitPrice?: number; totalPrice?: number }[]) ?? [];
      const itemStr = items.map((i) => `${i.productName ?? '?'} ×${i.quantity ?? 1} @ ₹${i.unitPrice ?? 0}`).join(' | ');
      return [
        toISTString(o.createdAt),
        str(d.orderNumber),
        str(d.customerName),
        str(d.customerPhone),
        str(d.customerEmail),
        str((ship as Rec).city ?? d.city),
        str(d.status ?? o.status),
        str(d.paymentStatus),
        str(d.paymentMethod),
        num(d.subtotal),
        num(d.discount),
        num(d.totalAmount ?? d.total),
        itemStr,
      ];
    });
    const wsSales = XLSX.utils.aoa_to_sheet([salesHeader, ...salesData]);
    wsSales['!cols'] = [
      { wch: 20 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 26 },
      { wch: 14 }, { wch: 20 }, { wch: 16 }, { wch: 16 },
      { wch: 14 }, { wch: 12 }, { wch: 16 }, { wch: 60 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSales, 'Sales');

    // ── Sheet 3: Rentals ──────────────────────────────────────────────────────
    const rentalHeader = [
      'Date (IST)', 'Rental ID', 'Customer Name', 'Customer Phone', 'Customer Email',
      'Product', 'Duration', 'Start Date', 'End Date',
      'Status', 'Payment Status', 'Monthly Amount (₹)', 'Amount Paid (₹)',
    ];
    const rentalData = rentals.map((r) => {
      const d = r.data as Rec;
      return [
        toISTString(r.createdAt),
        str(d.rentalId),
        str(d.customerName),
        str(d.customerPhone),
        str(d.customerEmail),
        str(d.productName),
        str(d.duration),
        str(d.startDate),
        str(d.endDate),
        str(d.status ?? r.status),
        str(d.rentalPaymentStatus),
        num(d.monthlyAmount ?? d.totalAmount),
        num(d.paymentAmount),
      ];
    });
    const wsRentals = XLSX.utils.aoa_to_sheet([rentalHeader, ...rentalData]);
    wsRentals['!cols'] = [
      { wch: 20 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 26 },
      { wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
      { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsRentals, 'Rentals');

    // ── Sheet 4: Repairs ──────────────────────────────────────────────────────
    const repairHeader = [
      'Date (IST)', 'Ticket Number', 'Customer Name', 'Customer Phone', 'Customer Email',
      'City', 'Equipment Type', 'Brand', 'Service Type', 'Priority',
      'Issue Description', 'Assigned Technician',
      'Estimated Cost (₹)', 'Status', 'Payment Status', 'Amount Paid (₹)',
    ];
    const repairData = repairs.map((r) => {
      const d = r.data as Rec;
      return [
        toISTString(r.createdAt),
        str(d.ticketNumber),
        str(d.customerName),
        str(d.customerPhone),
        str(d.customerEmail),
        str(d.city),
        str(d.equipmentType),
        str(d.brand),
        str(d.serviceType),
        str(d.priority),
        str(d.issueDescription),
        str(d.assignedTechnician),
        num(d.estimatedCost),
        str(d.status ?? r.status),
        str(d.repairPaymentStatus),
        num(d.paymentAmount),
      ];
    });
    const wsRepairs = XLSX.utils.aoa_to_sheet([repairHeader, ...repairData]);
    wsRepairs['!cols'] = [
      { wch: 20 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 26 },
      { wch: 14 }, { wch: 18 }, { wch: 14 }, { wch: 24 }, { wch: 24 },
      { wch: 40 }, { wch: 20 },
      { wch: 18 }, { wch: 20 }, { wch: 16 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsRepairs, 'Repairs');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `zimedcare-report-${label.replace(/[\s–—]/g, '-').replace(/[^a-zA-Z0-9\-]/g, '')}.xlsx`;

    return new Response(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}
