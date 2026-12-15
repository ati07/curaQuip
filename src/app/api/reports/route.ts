import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

const IST_MS = 5.5 * 60 * 60 * 1000;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Convert an IST calendar date + time to a UTC Date for DB queries
function istToUtc(year: number, month0: number, day: number, h: number, mi: number, s: number): Date {
  return new Date(Date.UTC(year, month0, day, h, mi, s, 0) - IST_MS);
}

interface PeriodRange {
  start: Date; end: Date;
  prevStart: Date; prevEnd: Date;
  label: string; prevLabel: string;
}

function getPeriodRange(period: string, anchor: string): PeriodRange {
  // anchor is YYYY-MM-DD treated as an IST date
  const parts = anchor.split('-').map(Number);
  const ay = parts[0], am0 = parts[1] - 1, ad = parts[2];

  if (period === 'weekly') {
    // Find Monday of the ISO week containing anchor (IST calendar)
    const dow = new Date(Date.UTC(ay, am0, ad)).getUTCDay(); // 0=Sun
    const daysFromMon = (dow + 6) % 7;
    // Monday and Sunday of this week (using Date.UTC overflow arithmetic)
    const monUtcTs = Date.UTC(ay, am0, ad - daysFromMon);
    const mon = new Date(monUtcTs);
    const sun = new Date(monUtcTs + 6 * 86400000);

    const start = istToUtc(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate(), 0, 0, 0);
    const end   = istToUtc(sun.getUTCFullYear(), sun.getUTCMonth(), sun.getUTCDate(), 23, 59, 59);

    const prevMonTs = monUtcTs - 7 * 86400000;
    const prevMon = new Date(prevMonTs);
    const prevSun = new Date(prevMonTs + 6 * 86400000);
    const prevStart = istToUtc(prevMon.getUTCFullYear(), prevMon.getUTCMonth(), prevMon.getUTCDate(), 0, 0, 0);
    const prevEnd   = istToUtc(prevSun.getUTCFullYear(), prevSun.getUTCMonth(), prevSun.getUTCDate(), 23, 59, 59);

    const fmt = (d: Date) => `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
    return {
      start, end, prevStart, prevEnd,
      label:     `${fmt(mon)} – ${fmt(sun)} ${sun.getUTCFullYear()}`,
      prevLabel: `${fmt(prevMon)} – ${fmt(prevSun)} ${prevSun.getUTCFullYear()}`,
    };
  }

  if (period === 'monthly') {
    const start     = istToUtc(ay, am0, 1, 0, 0, 0);
    const end       = istToUtc(ay, am0 + 1, 0, 23, 59, 59); // day 0 of next month = last day of this
    const prevStart = istToUtc(ay, am0 - 1, 1, 0, 0, 0);
    const prevEnd   = istToUtc(ay, am0, 0, 23, 59, 59);

    const prevStartD = new Date(Date.UTC(ay, am0 - 1, 1));
    return {
      start, end, prevStart, prevEnd,
      label:     `${MONTH_NAMES[am0]} ${ay}`,
      prevLabel: `${MONTH_NAMES[prevStartD.getUTCMonth()]} ${prevStartD.getUTCFullYear()}`,
    };
  }

  // yearly
  return {
    start:     istToUtc(ay, 0, 1, 0, 0, 0),
    end:       istToUtc(ay, 11, 31, 23, 59, 59),
    prevStart: istToUtc(ay - 1, 0, 1, 0, 0, 0),
    prevEnd:   istToUtc(ay - 1, 11, 31, 23, 59, 59),
    label:     String(ay),
    prevLabel: String(ay - 1),
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type Rec = Record<string, unknown>;

function tally(values: string[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const v of values) if (v) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
}

function sumField(rows: Rec[], field: string): number {
  return rows.reduce((acc, r) => acc + (Number(r[field]) || 0), 0);
}

function countPaid(rows: Rec[], statusField: string): number {
  return rows.filter((r) => String(r[statusField] ?? '').toLowerCase() === 'paid').length;
}

function revenueWherePaid(rows: Rec[], statusField: string, amountField: string): number {
  return rows
    .filter((r) => String(r[statusField] ?? '').toLowerCase() === 'paid')
    .reduce((acc, r) => acc + (Number(r[amountField]) || 0), 0);
}

// ── Route ─────────────────────────────────────────────────────────────────────

export async function GET(req: Request) {
  return handle(async () => {
    const url    = new URL(req.url);
    const period = url.searchParams.get('period') ?? 'monthly';
    const anchor = url.searchParams.get('anchor') ?? new Date().toISOString().slice(0, 10);

    const { start, end, prevStart, prevEnd, label, prevLabel } = getPeriodRange(period, anchor);

    const baseWhere = (s: Date, e: Date) => ({
      createdAt: { gte: s, lte: e },
      isDeleted: false,
      isMockData: false,
    });

    // Fetch all data in parallel
    const [
      orders, prevOrders,
      rentals, prevRentals,
      repairs, prevRepairs,
    ] = await Promise.all([
      prisma.order.findMany({ where: baseWhere(start, end), select: { status: true, data: true } }),
      prisma.order.findMany({ where: baseWhere(prevStart, prevEnd), select: { data: true } }),
      prisma.rental.findMany({ where: { createdAt: { gte: start, lte: end }, isDeleted: false, isMockData: false }, select: { status: true, data: true } }),
      prisma.rental.findMany({ where: { createdAt: { gte: prevStart, lte: prevEnd }, isDeleted: false, isMockData: false }, select: { data: true } }),
      prisma.repairRequest.findMany({ where: baseWhere(start, end), select: { status: true, data: true } }),
      prisma.repairRequest.findMany({ where: baseWhere(prevStart, prevEnd), select: { data: true } }),
    ]);

    // ── Sales ─────────────────────────────────────────────────────────────────
    const od  = orders.map((o) => o.data as Rec);
    const pod = prevOrders.map((o) => o.data as Rec);

    const salesRevenue     = revenueWherePaid(od, 'paymentStatus', 'totalAmount');
    const prevSalesRevenue = revenueWherePaid(pod, 'paymentStatus', 'totalAmount');
    const salesPaidCount   = countPaid(od, 'paymentStatus');

    // Top products from items arrays
    const productMap = new Map<string, { units: number; revenue: number }>();
    for (const o of od) {
      const items = (o.items as { productName?: string; quantity?: number; totalPrice?: number }[]) ?? [];
      for (const item of items) {
        const name = item.productName ?? 'Unknown';
        const prev = productMap.get(name) ?? { units: 0, revenue: 0 };
        productMap.set(name, {
          units:   prev.units + (item.quantity ?? 1),
          revenue: prev.revenue + (item.totalPrice ?? 0),
        });
      }
    }
    const topProducts = [...productMap.entries()]
      .sort((a, b) => b[1].units - a[1].units)
      .slice(0, 5)
      .map(([name, v]) => ({ name, ...v }));

    const salesSection = {
      count:          orders.length,
      prevCount:      prevOrders.length,
      revenue:        salesRevenue,
      prevRevenue:    prevSalesRevenue,
      paidCount:      salesPaidCount,
      avgOrderValue:  salesPaidCount > 0 ? Math.round(salesRevenue / salesPaidCount) : 0,
      byStatus:       tally(orders.map((o) => o.status)),
      byPaymentStatus:tally(od.map((o) => String(o.paymentStatus ?? ''))),
      byPaymentMethod:tally(od.map((o) => String(o.paymentMethod ?? '')).filter(Boolean)),
      topProducts,
    };

    // ── Rentals ───────────────────────────────────────────────────────────────
    const rd  = rentals.map((r) => r.data as Rec);
    const prd = prevRentals.map((r) => r.data as Rec);

    const rentalsSection = {
      count:       rentals.length,
      prevCount:   prevRentals.length,
      revenue:     revenueWherePaid(rd, 'rentalPaymentStatus', 'paymentAmount'),
      prevRevenue: revenueWherePaid(prd, 'rentalPaymentStatus', 'paymentAmount'),
      activeCount: rentals.filter((r) => r.status === 'Active' || r.status === 'active').length,
      byStatus:    tally(rentals.map((r) => r.status)),
      byProduct:   tally(rd.map((r) => String(r.productName ?? '')).filter(Boolean)),
    };

    // ── Repairs ───────────────────────────────────────────────────────────────
    const repd  = repairs.map((r) => r.data as Rec);
    const prepd = prevRepairs.map((r) => r.data as Rec);

    const repairsSection = {
      count:          repairs.length,
      prevCount:      prevRepairs.length,
      revenue:        revenueWherePaid(repd, 'repairPaymentStatus', 'paymentAmount'),
      prevRevenue:    revenueWherePaid(prepd, 'repairPaymentStatus', 'paymentAmount'),
      completedCount: repairs.filter((r) => r.status === 'Completed').length,
      byStatus:       tally(repairs.map((r) => r.status)),
      byServiceType:  tally(repd.map((r) => String(r.serviceType ?? '')).filter(Boolean)),
      byEquipmentType:tally(repd.map((r) => String(r.equipmentType ?? '')).filter(Boolean)),
      byBrand:        tally(repd.map((r) => String(r.brand ?? '')).filter(Boolean)),
      byCity:         tally(repd.map((r) => String(r.city ?? '')).filter(Boolean)),
    };

    // ── Summary ───────────────────────────────────────────────────────────────
    return {
      period: {
        label, prevLabel,
        start: start.toISOString(),
        end:   end.toISOString(),
      },
      summary: {
        totalRevenue:     salesSection.revenue + rentalsSection.revenue + repairsSection.revenue,
        prevTotalRevenue: salesSection.prevRevenue + rentalsSection.prevRevenue + repairsSection.prevRevenue,
        orderCount:       salesSection.count,
        prevOrderCount:   salesSection.prevCount,
        rentalCount:      rentalsSection.count,
        prevRentalCount:  rentalsSection.prevCount,
        repairCount:      repairsSection.count,
        prevRepairCount:  repairsSection.prevCount,
      },
      sales:   salesSection,
      rentals: rentalsSection,
      repairs: repairsSection,
    };
  });
}
