import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';
import { getPeriodRange, tally, countPaid, revenueWherePaid, filterActive, type Rec } from '@/lib/reports';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const url    = new URL(req.url);
    const period = url.searchParams.get('period') ?? 'monthly';
    const anchor = url.searchParams.get('anchor') ?? new Date().toISOString().slice(0, 10);
    const start_ = url.searchParams.get('start') ?? undefined;
    const end_   = url.searchParams.get('end') ?? undefined;

    const { start, end, prevStart, prevEnd, label, prevLabel } =
      getPeriodRange(period, { anchor, start: start_, end: end_ });

    const baseWhere = (s: Date, e: Date) => ({
      createdAt:  { gte: s, lte: e },
      isDeleted:  false,
      isMockData: false,
    });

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
    // Normalize: older orders only store `total`, not `totalAmount`
    const od  = orders.map((o) => { const d = o.data as Rec; return { ...d, totalAmount: d.totalAmount ?? d.total } as Rec; });
    const pod = prevOrders.map((o) => { const d = o.data as Rec; return { ...d, totalAmount: d.totalAmount ?? d.total } as Rec; });

    // Exclude cancelled / returned / refunded from all revenue and count metrics
    const activeOd  = filterActive(od);
    const activePod = filterActive(pod);

    const salesRevenue   = revenueWherePaid(activeOd, 'paymentStatus', 'totalAmount');
    const salesPaidCount = countPaid(activeOd, 'paymentStatus');

    const productMap = new Map<string, { units: number; revenue: number }>();
    for (const o of activeOd) {
      const items = (o.items as { productName?: string; quantity?: number; totalPrice?: number }[]) ?? [];
      for (const item of items) {
        const name = item.productName ?? 'Unknown';
        const prev = productMap.get(name) ?? { units: 0, revenue: 0 };
        productMap.set(name, { units: prev.units + (item.quantity ?? 1), revenue: prev.revenue + (item.totalPrice ?? 0) });
      }
    }
    const topProducts = [...productMap.entries()]
      .sort((a, b) => b[1].units - a[1].units).slice(0, 5)
      .map(([name, v]) => ({ name, ...v }));

    const salesSection = {
      count:           orders.filter((o) => !['Cancelled', 'Returned', 'Refunded'].includes(o.status)).length,
      prevCount:       activePod.length,
      revenue:         salesRevenue,
      prevRevenue:     revenueWherePaid(activePod, 'paymentStatus', 'totalAmount'),
      paidCount:       salesPaidCount,
      avgOrderValue:   salesPaidCount > 0 ? Math.round(salesRevenue / salesPaidCount) : 0,
      byStatus:        tally(orders.map((o) => o.status)),
      byPaymentStatus: tally(od.map((o) => String(o.paymentStatus ?? ''))),
      byPaymentMethod: tally(od.map((o) => String(o.paymentMethod ?? '')).filter(Boolean)),
      topProducts,
    };

    // ── Rentals ───────────────────────────────────────────────────────────────
    const rd  = rentals.map((r) => r.data as Rec);
    const prd = prevRentals.map((r) => r.data as Rec);

    const rentalsSection = {
      count:       rentals.filter((r) => r.status !== 'Cancelled').length,
      prevCount:   filterActive(prd).length,
      revenue:     revenueWherePaid(filterActive(rd),  'rentalPaymentStatus', 'totalAmount'),
      prevRevenue: revenueWherePaid(filterActive(prd), 'rentalPaymentStatus', 'totalAmount'),
      activeCount: rentals.filter((r) => r.status === 'Active' || r.status === 'active').length,
      byStatus:    tally(rentals.map((r) => r.status)),
      byProduct:   tally(rd.map((r) => String(r.productName ?? '')).filter(Boolean)),
    };

    // ── Repairs ───────────────────────────────────────────────────────────────
    // Normalize: fall back to finalCost / estimatedCost when paymentAmount is absent
    const repd  = repairs.map((r)     => { const d = r.data as Rec; return { ...d, paymentAmount: d.paymentAmount ?? d.finalCost ?? d.estimatedCost } as Rec; });
    const prepd = prevRepairs.map((r) => { const d = r.data as Rec; return { ...d, paymentAmount: d.paymentAmount ?? d.finalCost ?? d.estimatedCost } as Rec; });

    const repairsSection = {
      count:           repairs.filter((r) => r.status !== 'Cancelled').length,
      prevCount:       filterActive(prepd).length,
      revenue:         revenueWherePaid(filterActive(repd),  'repairPaymentStatus', 'paymentAmount'),
      prevRevenue:     revenueWherePaid(filterActive(prepd), 'repairPaymentStatus', 'paymentAmount'),
      completedCount:  repairs.filter((r) => r.status === 'Completed').length,
      byStatus:        tally(repairs.map((r) => r.status)),
      byServiceType:   tally(repd.map((r) => String(r.serviceType ?? '')).filter(Boolean)),
      byEquipmentType: tally(repd.map((r) => String(r.equipmentType ?? '')).filter(Boolean)),
      byBrand:         tally(repd.map((r) => String(r.brand ?? '')).filter(Boolean)),
      byCity:          tally(repd.map((r) => String(r.city ?? '')).filter(Boolean)),
    };

    return {
      period: { label, prevLabel, start: start.toISOString(), end: end.toISOString() },
      summary: {
        totalRevenue:     salesSection.revenue + rentalsSection.revenue + repairsSection.revenue,
        prevTotalRevenue: salesSection.prevRevenue + rentalsSection.prevRevenue + repairsSection.prevRevenue,
        orderCount:       salesSection.count,  prevOrderCount:  salesSection.prevCount,
        rentalCount:      rentalsSection.count, prevRentalCount: rentalsSection.prevCount,
        repairCount:      repairsSection.count, prevRepairCount: repairsSection.prevCount,
      },
      sales:   salesSection,
      rentals: rentalsSection,
      repairs: repairsSection,
    };
  });
}
