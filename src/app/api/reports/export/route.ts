import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { getPeriodRange, revenueWherePaid, toISTString, type Rec } from '@/lib/reports';

export const dynamic = 'force-dynamic';

function str(v: unknown): string {
  return v == null ? '' : String(v);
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

    const od   = orders.map((o) => o.data as Rec);
    const rd   = rentals.map((r) => r.data as Rec);
    const repd = repairs.map((r) => r.data as Rec);
    const pod  = prevOrders.map((o) => o.data as Rec);
    const prd  = prevRentals.map((r) => r.data as Rec);
    const prepd = prevRepairs.map((r) => r.data as Rec);

    const salesRev   = revenueWherePaid(od, 'paymentStatus', 'totalAmount');
    const rentRev    = revenueWherePaid(rd, 'rentalPaymentStatus', 'paymentAmount');
    const repRev     = revenueWherePaid(repd, 'repairPaymentStatus', 'paymentAmount');
    const pSalesRev  = revenueWherePaid(pod, 'paymentStatus', 'totalAmount');
    const pRentRev   = revenueWherePaid(prd, 'rentalPaymentStatus', 'paymentAmount');
    const pRepRev    = revenueWherePaid(prepd, 'repairPaymentStatus', 'paymentAmount');

    const wb = XLSX.utils.book_new();

    // ── Sheet 1: Summary ──────────────────────────────────────────────────────
    const summaryRows = [
      ['Zimedcare Business Report'],
      [''],
      ['Period', label],
      ['Previous Period', prevLabel],
      ['Generated', toISTString(new Date())],
      [''],
      ['Metric', `${label} (Current)`, `${prevLabel} (Previous)`, 'Change'],
      ['Total Revenue (₹)', salesRev + rentRev + repRev, pSalesRev + pRentRev + pRepRev, ''],
      ['Sales Revenue (₹)', salesRev, pSalesRev, ''],
      ['Rentals Revenue (₹)', rentRev, pRentRev, ''],
      ['Repairs Revenue (₹)', repRev, pRepRev, ''],
      ['Order Count', orders.length, prevOrders.length, ''],
      ['Rental Count', rentals.length, prevRentals.length, ''],
      ['Repair Count', repairs.length, prevRepairs.length, ''],
    ];
    // Fill Change column
    for (let i = 7; i <= 13; i++) {
      const curr = summaryRows[i][1] as number;
      const prev = summaryRows[i][2] as number;
      summaryRows[i][3] = prev === 0 ? '—' : `${((curr - prev) / prev * 100).toFixed(1)}%`;
    }
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    // ── Sheet 2: Sales ────────────────────────────────────────────────────────
    const salesHeader = ['Date (IST)', 'Order Status', 'Payment Status', 'Payment Method', 'Total Amount (₹)', 'Items'];
    const salesData = orders.map((o) => {
      const d = o.data as Rec;
      const items = (d.items as { productName?: string; quantity?: number }[]) ?? [];
      const itemStr = items.map((i) => `${i.productName ?? '?'} ×${i.quantity ?? 1}`).join(', ');
      return [
        toISTString(o.createdAt),
        str(d.status ?? o.status),
        str(d.paymentStatus),
        str(d.paymentMethod),
        Number(d.totalAmount) || 0,
        itemStr,
      ];
    });
    const wsSales = XLSX.utils.aoa_to_sheet([salesHeader, ...salesData]);
    wsSales['!cols'] = [{ wch: 20 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, wsSales, 'Sales');

    // ── Sheet 3: Rentals ──────────────────────────────────────────────────────
    const rentalHeader = ['Date (IST)', 'Status', 'Product', 'Payment Status', 'Amount (₹)'];
    const rentalData = rentals.map((r) => {
      const d = r.data as Rec;
      return [
        toISTString(r.createdAt),
        str(d.status ?? r.status),
        str(d.productName),
        str(d.rentalPaymentStatus),
        Number(d.paymentAmount) || 0,
      ];
    });
    const wsRentals = XLSX.utils.aoa_to_sheet([rentalHeader, ...rentalData]);
    wsRentals['!cols'] = [{ wch: 20 }, { wch: 14 }, { wch: 30 }, { wch: 16 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsRentals, 'Rentals');

    // ── Sheet 4: Repairs ──────────────────────────────────────────────────────
    const repairHeader = ['Date (IST)', 'Status', 'Service Type', 'Equipment Type', 'Brand', 'City', 'Payment Status', 'Amount (₹)'];
    const repairData = repairs.map((r) => {
      const d = r.data as Rec;
      return [
        toISTString(r.createdAt),
        str(d.status ?? r.status),
        str(d.serviceType),
        str(d.equipmentType),
        str(d.brand),
        str(d.city),
        str(d.repairPaymentStatus),
        Number(d.paymentAmount) || 0,
      ];
    });
    const wsRepairs = XLSX.utils.aoa_to_sheet([repairHeader, ...repairData]);
    wsRepairs['!cols'] = [{ wch: 20 }, { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 16 }, { wch: 14 }, { wch: 16 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsRepairs, 'Repairs');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `zimedcare-report-${label.replace(/\s/g, '-').replace(/[^a-zA-Z0-9\-]/g, '')}.xlsx`;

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
