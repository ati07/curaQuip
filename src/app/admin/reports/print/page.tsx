'use client';

import React, { useState, useEffect, use } from 'react';
import { COMPANY } from '@/lib/company';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// ── Types (mirror from main reports page) ─────────────────────────────────────

interface TallyItem  { label: string; count: number }
interface TopProduct { name: string; units: number; revenue: number }

interface OrderRecord {
  orderNumber: string; createdAt: string; status: string;
  customerName: string; customerPhone: string;
  items: { productName?: string; quantity?: number; unitPrice?: number; mrp?: number }[];
  totalAmount: number; paymentStatus: string; paymentMethod: string; deliveryFee: number;
}
interface RentalRecord {
  rentalId: string; createdAt: string; status: string;
  customerName: string; customerPhone: string;
  productName: string; startDate: string; endDate: string;
  monthlyAmount: number; duration: string; totalAmount: number;
  rentalPaymentStatus: string; refundAmount: number; deliveryCharge: number;
}
interface RepairRecord {
  ticketNumber: string; createdAt: string; status: string;
  customerName: string; customerPhone: string; city: string;
  equipmentType: string; brand: string; serviceType: string;
  contactDate: string; cost: number; repairPaymentStatus: string;
}

interface SalesSection {
  count: number; prevCount: number; revenue: number; prevRevenue: number;
  profit: number; paidCount: number; avgOrderValue: number;
  byStatus: TallyItem[]; byPaymentStatus: TallyItem[];
  byPaymentMethod: TallyItem[]; topProducts: TopProduct[];
}
interface RentalsSection {
  count: number; prevCount: number; revenue: number; prevRevenue: number;
  activeCount: number; byStatus: TallyItem[]; byProduct: TallyItem[];
}
interface RepairsSection {
  count: number; prevCount: number; revenue: number; prevRevenue: number;
  completedCount: number; byStatus: TallyItem[]; byServiceType: TallyItem[];
  byEquipmentType: TallyItem[]; byBrand: TallyItem[]; byCity: TallyItem[];
}
interface ReportData {
  period: { label: string; prevLabel: string; start: string; end: string };
  summary: {
    totalRevenue: number; prevTotalRevenue: number;
    orderCount: number; prevOrderCount: number;
    rentalCount: number; prevRentalCount: number;
    repairCount: number; prevRepairCount: number;
  };
  sales: SalesSection; rentals: RentalsSection; repairs: RepairsSection;
  orderRecords: OrderRecord[]; rentalRecords: RentalRecord[]; repairRecords: RepairRecord[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const fmtRupee = (n: number) =>
  `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function pctChange(curr: number, prev: number): string {
  if (prev === 0) return '—';
  const c = ((curr - prev) / prev) * 100;
  return `${c >= 0 ? '+' : ''}${c.toFixed(1)}%`;
}

function BreakdownTable({ rows }: { rows: TallyItem[] }) {
  if (!rows.length) return <p className="text-xs text-gray-400 italic">No data</p>;
  return (
    <table className="w-full text-xs border-collapse">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-gray-100">
            <td className="py-1 pr-3 text-gray-700">{r.label || '(blank)'}</td>
            <td className="py-1 text-right font-semibold text-gray-900">{r.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="bg-gray-800 text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 mt-6 mb-3 rounded">
      {title}
    </div>
  );
}

function KpiRow({ items }: { items: { label: string; value: string; sub?: string }[] }) {
  return (
    <div className="grid grid-cols-4 gap-3 mb-4">
      {items.map(({ label, value, sub }) => (
        <div key={label} className="border border-gray-200 rounded p-2 text-center">
          <div className="text-[10px] text-gray-500 uppercase tracking-wide">{label}</div>
          <div className="text-sm font-black text-gray-900 mt-0.5">{value}</div>
          {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
        </div>
      ))}
    </div>
  );
}

// ── Print Page ─────────────────────────────────────────────────────────────────

interface PrintPageProps {
  searchParams: Promise<{ period?: string; anchor?: string; start?: string; end?: string }>;
}

export default function ReportPrintPage({ searchParams }: PrintPageProps) {
  const sp = use(searchParams);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Build URL at render time (after use() has resolved sp) so the effect dep is stable
  const reportUrl = (() => {
    const params = new URLSearchParams();
    if (sp.period) params.set('period', sp.period);
    if (sp.anchor) params.set('anchor', sp.anchor);
    if (sp.start)  params.set('start', sp.start);
    if (sp.end)    params.set('end', sp.end);
    return `/api/reports?${params.toString()}`;
  })();

  useEffect(() => {
    fetch(reportUrl)
      .then((r) => r.json())
      .then((json) => { setData(json); setLoading(false); })
      .catch((e) => { setError(String(e)); setLoading(false); });
  }, [reportUrl]);

  // Auto-print once data is loaded
  useEffect(() => {
    if (data) {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
  }, [data]);

  if (loading) {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-400 text-sm">Loading report…</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-red-500 text-sm">{error || 'Failed to load report'}</p>
      </main>
    );
  }

  const { summary, sales, rentals, repairs, period, orderRecords, rentalRecords, repairRecords } = data;

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const RATE_LABEL: Record<string, string> = { monthly: '/mo', weekly: '/wk', daily: '/day', quarterly: '/qtr', yearly: '/yr' };
  const generatedAt = new Date().toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <main className="min-h-screen bg-gray-50 py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar — hidden when printing */}
      <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <Link href="/admin/reports"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Back to Reports
        </Link>
        <button type="button" onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors">
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      {/* Document */}
      <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-0 print:rounded-none print:max-w-none print:p-6">

        {/* Header */}
        <div className="flex justify-between items-start pb-5 border-b border-gray-200">
          <div>
            <h1 className="text-lg font-black text-gray-900">{COMPANY.legalName}</h1>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {COMPANY.addressLine1}, {COMPANY.addressLine2}<br />
              {COMPANY.city}, {COMPANY.state} {COMPANY.postalCode} · GST: {COMPANY.gstIn}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xl font-black text-teal-700 uppercase tracking-tight">Business Report</div>
            <div className="text-xs text-gray-600 mt-1 space-y-0.5">
              <div><span className="text-gray-400">Period:</span> <strong>{period.label}</strong></div>
              <div><span className="text-gray-400">Generated:</span> {generatedAt}</div>
            </div>
          </div>
        </div>

        {/* Summary table */}
        <SectionHeader title="Summary" />
        <table className="w-full text-xs border-collapse mb-4">
          <thead>
            <tr className="bg-gray-50 text-gray-500 uppercase tracking-wide text-[10px]">
              <th className="text-left py-2 px-3 font-bold border border-gray-200">Metric</th>
              <th className="text-right py-2 px-3 font-bold border border-gray-200">{period.label}</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: 'Total Revenue', value: summary.totalRevenue, money: true },
              { label: 'Sales Revenue', value: sales.revenue, money: true },
              { label: 'Sales Profit', value: sales.profit, money: true },
              { label: 'Rentals Revenue', value: rentals.revenue, money: true },
              { label: 'Repairs Revenue', value: repairs.revenue, money: true },
              { label: 'Orders', value: summary.orderCount, money: false },
              { label: 'Rentals', value: summary.rentalCount, money: false },
              { label: 'Repairs', value: summary.repairCount, money: false },
            ].map(({ label, value, money }) => (
              <tr key={label} className="border-b border-gray-100">
                <td className="py-1.5 px-3 text-gray-700 border border-gray-200">{label}</td>
                <td className="py-1.5 px-3 text-right font-semibold text-gray-900 border border-gray-200">
                  {money ? fmtRupee(value) : value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Sales section */}
        <SectionHeader title="Sales" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(sales.revenue) },
          { label: 'Profit', value: fmtRupee(sales.profit) },
          { label: 'Paid Orders', value: String(sales.paidCount), sub: `of ${sales.count}` },
          { label: 'Avg Order Value', value: fmtRupee(sales.avgOrderValue), sub: 'paid orders' },
        ]} />
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Order Status</div>
            <BreakdownTable rows={sales.byStatus} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Payment Status</div>
            <BreakdownTable rows={sales.byPaymentStatus} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Payment Method</div>
            <BreakdownTable rows={sales.byPaymentMethod} />
          </div>
        </div>
        {/* Orders detail table */}
        {orderRecords.length > 0 && (
          <>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1 mt-4">Orders Detail</div>
            <table className="w-full text-[9px] border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[9px] uppercase">
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Order #</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Date</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Customer</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Items</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Total</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Profit</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Payment</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Status</th>
                </tr>
              </thead>
              <tbody>
                {orderRecords.map((o) => (
                  <tr key={o.orderNumber} className="border-b border-gray-100">
                    <td className="py-1.5 px-2 font-mono font-bold text-gray-900 border border-gray-200">{o.orderNumber}</td>
                    <td className="py-1.5 px-2 text-gray-600 border border-gray-200 whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                    <td className="py-1.5 px-2 text-gray-800 border border-gray-200">
                      <div>{o.customerName}</div>
                      <div className="text-gray-400">{o.customerPhone}</div>
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200 max-w-[140px]">
                      {o.items.map((i) => `${i.productName ?? ''} (${i.quantity ?? 1})`).join(', ')}
                    </td>
                    <td className="py-1.5 px-2 text-right font-semibold text-gray-900 border border-gray-200">
                      <div>{fmtRupee(o.totalAmount)}</div>
                      {o.deliveryFee > 0 && <div className="text-gray-400">+{fmtRupee(o.deliveryFee)} del</div>}
                    </td>
                    <td className="py-1.5 px-2 text-right border border-gray-200">
                      {(() => {
                        const p = o.items.reduce((s, item) =>
                          item.mrp != null ? s + ((item.unitPrice ?? 0) - item.mrp) * (item.quantity ?? 1) : s, 0);
                        if (p === 0) return <span className="text-gray-400">—</span>;
                        return <span className={`font-semibold ${p >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          {p >= 0 ? '+' : ''}{fmtRupee(p)}
                        </span>;
                      })()}
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">
                      <div>{o.paymentStatus}</div>
                      {o.paymentMethod && <div className="text-gray-400">{o.paymentMethod}</div>}
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* Rentals section */}
        <SectionHeader title="Rentals" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(rentals.revenue) },
          { label: 'Rentals', value: String(rentals.count) },
          { label: 'Active', value: String(rentals.activeCount), sub: 'in period' },
          { label: 'Avg Value', value: rentals.count > 0 ? fmtRupee(Math.round(rentals.revenue / rentals.count)) : '—' },
        ]} />

        {/* Rentals detail table */}
        {rentalRecords.length > 0 && (
          <>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1 mt-4">Rentals Detail</div>
            <table className="w-full text-[9px] border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[9px] uppercase">
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Rental ID</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Created</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Patient</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Equipment</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Period</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Total</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Payment</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Status</th>
                </tr>
              </thead>
              <tbody>
                {rentalRecords.map((r) => (
                  <tr key={r.rentalId} className="border-b border-gray-100">
                    <td className="py-1.5 px-2 font-mono font-bold text-gray-900 border border-gray-200">{r.rentalId}</td>
                    <td className="py-1.5 px-2 text-gray-600 border border-gray-200 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                    <td className="py-1.5 px-2 text-gray-800 border border-gray-200">
                      <div>{r.customerName}</div>
                      <div className="text-gray-400">{r.customerPhone}</div>
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{r.productName}</td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200 whitespace-nowrap">
                      <div>{r.startDate}</div>
                      <div className="text-gray-400">→ {r.endDate}</div>
                    </td>
                    <td className="py-1.5 px-2 text-right font-semibold text-gray-900 border border-gray-200">
                      <div>{fmtRupee(r.totalAmount)}</div>
                      <div className="text-gray-400">{fmtRupee(r.monthlyAmount)}{RATE_LABEL[r.duration] ?? '/mo'}</div>
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">
                      <div>{r.rentalPaymentStatus}</div>
                      {r.refundAmount > 0 && (
                        <div className="text-red-600 text-[8px]">Refund: −{fmtRupee(r.refundAmount)} · Net: {fmtRupee((r.totalAmount || 0) - r.refundAmount)}</div>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* Repairs section */}
        <SectionHeader title="Repairs & Servicing" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(repairs.revenue) },
          { label: 'Repairs', value: String(repairs.count) },
          { label: 'Completed', value: String(repairs.completedCount), sub: `of ${repairs.count}` },
          { label: 'Avg Value', value: repairs.completedCount > 0 ? fmtRupee(Math.round(repairs.revenue / repairs.completedCount)) : '—' },
        ]} />

        {/* Repairs detail table */}
        {repairRecords.length > 0 && (
          <>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1 mt-4">Repairs Detail</div>
            <table className="w-full text-[9px] border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[9px] uppercase">
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Ticket #</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Date</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Customer</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Equipment</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Service</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Cost</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Payment</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Status</th>
                </tr>
              </thead>
              <tbody>
                {repairRecords.map((r) => (
                  <tr key={r.ticketNumber} className="border-b border-gray-100">
                    <td className="py-1.5 px-2 font-mono font-bold text-gray-900 border border-gray-200">{r.ticketNumber}</td>
                    <td className="py-1.5 px-2 text-gray-600 border border-gray-200 whitespace-nowrap">
                      {fmtDate(r.contactDate || r.createdAt)}
                    </td>
                    <td className="py-1.5 px-2 text-gray-800 border border-gray-200">
                      <div>{r.customerName}</div>
                      <div className="text-gray-400">{r.customerPhone}</div>
                      {r.city && <div className="text-gray-400">{r.city}</div>}
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">
                      <div>{r.equipmentType}</div>
                      <div className="text-gray-400">{r.brand}</div>
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{r.serviceType}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-gray-900 border border-gray-200">
                      {r.cost > 0 ? fmtRupee(r.cost) : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{r.repairPaymentStatus}</td>
                    <td className="py-1.5 px-2 text-gray-700 border border-gray-200">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* Partnership Split */}
        <SectionHeader title="Partnership Split" />
        {(() => {
          const yourSales    = Math.round(sales.profit * 0.5);
          const partSales    = Math.round(sales.profit * 0.5);
          const yourRentals  = Math.round(rentals.revenue * 0.35);
          const partRentals  = Math.round(rentals.revenue * 0.65);
          const yourRepairs  = Math.round(repairs.revenue * 0.35);
          const partRepairs  = Math.round(repairs.revenue * 0.65);
          const yourTotal    = yourSales + yourRentals + yourRepairs;
          const partTotal    = partSales + partRentals + partRepairs;
          const grandTotal   = sales.profit + rentals.revenue + repairs.revenue;
          return (
            <table className="w-full text-xs border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase">
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Module</th>
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Basis</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Total</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Zimedcare %</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Zimedcare Share</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Madina Medical %</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Madina Medical Share</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { module: 'Sales', basis: 'Profit', total: sales.profit, yourPct: '50%', yours: yourSales, partPct: '50%', part: partSales },
                  { module: 'Rentals', basis: 'Revenue', total: rentals.revenue, yourPct: '35%', yours: yourRentals, partPct: '65%', part: partRentals },
                  { module: 'Repairs', basis: 'Revenue', total: repairs.revenue, yourPct: '35%', yours: yourRepairs, partPct: '65%', part: partRepairs },
                ].map((row) => (
                  <tr key={row.module} className="border-b border-gray-100">
                    <td className="py-1.5 px-2 font-semibold text-gray-900 border border-gray-200">{row.module}</td>
                    <td className="py-1.5 px-2 text-gray-500 border border-gray-200">{row.basis}</td>
                    <td className="py-1.5 px-2 text-right text-gray-800 border border-gray-200">{fmtRupee(row.total)}</td>
                    <td className="py-1.5 px-2 text-right text-gray-500 border border-gray-200">{row.yourPct}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-teal-700 border border-gray-200">{fmtRupee(row.yours)}</td>
                    <td className="py-1.5 px-2 text-right text-gray-500 border border-gray-200">{row.partPct}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-gray-700 border border-gray-200">{fmtRupee(row.part)}</td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-bold">
                  <td className="py-2 px-2 text-gray-900 border border-gray-200" colSpan={2}>Total</td>
                  <td className="py-2 px-2 text-right text-gray-900 border border-gray-200">{fmtRupee(grandTotal)}</td>
                  <td className="py-2 px-2 border border-gray-200" />
                  <td className="py-2 px-2 text-right text-teal-700 border border-gray-200">{fmtRupee(yourTotal)}</td>
                  <td className="py-2 px-2 border border-gray-200" />
                  <td className="py-2 px-2 text-right text-gray-700 border border-gray-200">{fmtRupee(partTotal)}</td>
                </tr>
              </tbody>
            </table>
          );
        })()}

        {/* Footer */}
        <div className="pt-5 mt-4 border-t border-gray-200 text-[10px] text-gray-400 text-center">
          Generated by Zimedcare Admin · {COMPANY.email} · {COMPANY.phone} · {generatedAt}
        </div>
      </div>
    </main>
  );
}
