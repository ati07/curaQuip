'use client';

import React, { useState, useEffect, use } from 'react';
import { COMPANY } from '@/lib/company';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// ── Types (mirror from main reports page) ─────────────────────────────────────

interface TallyItem  { label: string; count: number }
interface TopProduct { name: string; units: number; revenue: number }

interface SalesSection {
  count: number; prevCount: number; revenue: number; prevRevenue: number;
  paidCount: number; avgOrderValue: number;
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

  useEffect(() => {
    const params = new URLSearchParams();
    if (sp.period) params.set('period', sp.period);
    if (sp.anchor) params.set('anchor', sp.anchor);
    if (sp.start)  params.set('start', sp.start);
    if (sp.end)    params.set('end', sp.end);

    fetch(`/api/reports?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => { setData(json); setLoading(false); })
      .catch((e) => { setError(String(e)); setLoading(false); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const { summary, sales, rentals, repairs, period } = data;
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
              <div><span className="text-gray-400">Previous:</span> <strong>{period.prevLabel}</strong></div>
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
              <th className="text-right py-2 px-3 font-bold border border-gray-200">{period.prevLabel}</th>
              <th className="text-right py-2 px-3 font-bold border border-gray-200">Change</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: 'Total Revenue', curr: summary.totalRevenue, prev: summary.prevTotalRevenue, money: true },
              { label: 'Sales Revenue', curr: sales.revenue, prev: sales.prevRevenue, money: true },
              { label: 'Rentals Revenue', curr: rentals.revenue, prev: rentals.prevRevenue, money: true },
              { label: 'Repairs Revenue', curr: repairs.revenue, prev: repairs.prevRevenue, money: true },
              { label: 'Orders', curr: summary.orderCount, prev: summary.prevOrderCount, money: false },
              { label: 'Rentals', curr: summary.rentalCount, prev: summary.prevRentalCount, money: false },
              { label: 'Repairs', curr: summary.repairCount, prev: summary.prevRepairCount, money: false },
            ].map(({ label, curr, prev, money }) => (
              <tr key={label} className="border-b border-gray-100">
                <td className="py-1.5 px-3 text-gray-700 border border-gray-200">{label}</td>
                <td className="py-1.5 px-3 text-right font-semibold text-gray-900 border border-gray-200">
                  {money ? fmtRupee(curr) : curr}
                </td>
                <td className="py-1.5 px-3 text-right text-gray-500 border border-gray-200">
                  {money ? fmtRupee(prev) : prev}
                </td>
                <td className={`py-1.5 px-3 text-right font-bold border border-gray-200 ${
                  pctChange(curr, prev).startsWith('+') ? 'text-green-700' :
                  pctChange(curr, prev).startsWith('-') ? 'text-red-600' : 'text-gray-400'
                }`}>
                  {pctChange(curr, prev)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Sales section */}
        <SectionHeader title="Sales" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(sales.revenue), sub: `prev ${fmtRupee(sales.prevRevenue)}` },
          { label: 'Orders', value: String(sales.count), sub: `prev ${sales.prevCount}` },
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
        {sales.topProducts.length > 0 && (
          <>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Top Products</div>
            <table className="w-full text-xs border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase">
                  <th className="text-left py-1.5 px-2 font-bold border border-gray-200">Product</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Units</th>
                  <th className="text-right py-1.5 px-2 font-bold border border-gray-200">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {sales.topProducts.map((p) => (
                  <tr key={p.name} className="border-b border-gray-100">
                    <td className="py-1.5 px-2 text-gray-800 border border-gray-200">{p.name}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-gray-900 border border-gray-200">{p.units}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-teal-700 border border-gray-200">{fmtRupee(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* Rentals section */}
        <SectionHeader title="Rentals" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(rentals.revenue), sub: `prev ${fmtRupee(rentals.prevRevenue)}` },
          { label: 'Rentals', value: String(rentals.count), sub: `prev ${rentals.prevCount}` },
          { label: 'Active', value: String(rentals.activeCount), sub: 'in period' },
          { label: 'vs Prev', value: pctChange(rentals.count, rentals.prevCount), sub: 'count change' },
        ]} />
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Status</div>
            <BreakdownTable rows={rentals.byStatus} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Product</div>
            <BreakdownTable rows={rentals.byProduct} />
          </div>
        </div>

        {/* Repairs section */}
        <SectionHeader title="Repairs & Servicing" />
        <KpiRow items={[
          { label: 'Revenue', value: fmtRupee(repairs.revenue), sub: `prev ${fmtRupee(repairs.prevRevenue)}` },
          { label: 'Repairs', value: String(repairs.count), sub: `prev ${repairs.prevCount}` },
          { label: 'Completed', value: String(repairs.completedCount), sub: `of ${repairs.count}` },
          { label: 'vs Prev', value: pctChange(repairs.count, repairs.prevCount), sub: 'count change' },
        ]} />
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Status</div>
            <BreakdownTable rows={repairs.byStatus} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Service Type</div>
            <BreakdownTable rows={repairs.byServiceType} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By City</div>
            <BreakdownTable rows={repairs.byCity} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Equipment Type</div>
            <BreakdownTable rows={repairs.byEquipmentType} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">By Brand</div>
            <BreakdownTable rows={repairs.byBrand} />
          </div>
        </div>

        {/* Footer */}
        <div className="pt-5 mt-4 border-t border-gray-200 text-[10px] text-gray-400 text-center">
          Generated by Zimedcare Admin · {COMPANY.email} · {COMPANY.phone} · {generatedAt}
        </div>
      </div>
    </main>
  );
}
