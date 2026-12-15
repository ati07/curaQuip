'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  Tooltip as ReTooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  FileBarChart2, TrendingUp, TrendingDown, Minus,
  ShoppingBag, Sparkles, Wrench, RefreshCw,
  IndianRupee, FileSpreadsheet, FileText, ChevronDown,
  Calendar,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────────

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

type Period = 'weekly' | 'monthly' | 'yearly' | 'custom';

// ── Color palette for charts ───────────────────────────────────────────────────

const CHART_COLORS = ['#2dd4bf', '#f59e0b', '#f43f5e', '#a78bfa', '#60a5fa', '#34d399'];

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtRupee(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
}

function pct(curr: number, prev: number): number | null {
  if (prev === 0) return null;
  return Math.round(((curr - prev) / prev) * 100);
}

function todayIST(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

// ── Small components ───────────────────────────────────────────────────────────

function Delta({ curr, prev }: { curr: number; prev: number }) {
  const change = pct(curr, prev);
  if (change === null) return <span className="text-slate-500 text-[11px]">—</span>;
  if (change > 0) return (
    <span className="inline-flex items-center gap-0.5 text-emerald-400 text-[11px] font-bold">
      <TrendingUp className="w-3 h-3" />+{change}%
    </span>
  );
  if (change < 0) return (
    <span className="inline-flex items-center gap-0.5 text-rose-400 text-[11px] font-bold">
      <TrendingDown className="w-3 h-3" />{change}%
    </span>
  );
  return <span className="inline-flex items-center gap-0.5 text-slate-400 text-[11px]"><Minus className="w-3 h-3" />0%</span>;
}

function KpiCard({ label, value, prev, icon: Icon, color, sub }: {
  label: string; value: string; prev?: number; curr?: number;
  icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{label}</span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="flex items-center gap-2">
        {prev !== undefined && (prev as unknown as number) >= 0 && (
          <Delta curr={Number(value.replace(/[^0-9.]/g, '')) || 0} prev={prev} />
        )}
        {sub && <span className="text-[11px] text-slate-500">{sub}</span>}
      </div>
    </div>
  );
}

function TallyTable({ rows }: { rows: TallyItem[] }) {
  if (!rows.length) return <p className="text-xs text-slate-500 italic">No data</p>;
  const max = rows[0].count;
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <div className="w-32 shrink-0 text-xs text-slate-300 truncate" title={r.label}>{r.label || '(blank)'}</div>
          <div className="flex-1 bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div className="h-full rounded-full bg-teal-500/60" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
          <div className="w-6 text-right text-xs font-bold text-slate-400 shrink-0">{r.count}</div>
        </div>
      ))}
    </div>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{title}</div>
      {children}
    </div>
  );
}

function SectionWrap({ title, icon: Icon, iconColor, children }: {
  title: string; icon: React.ElementType; iconColor: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconColor}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h2 className="text-sm font-black text-white">{title}</h2>
      </div>
      {children}
    </div>
  );
}

// Custom tooltip for recharts (dark theme)
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs shadow-xl">
      {label && <div className="text-slate-400 mb-1 font-bold">{label}</div>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-white font-bold">{typeof p.value === 'number' && p.value >= 1000 ? fmtRupee(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Charts ─────────────────────────────────────────────────────────────────────

function RevenueCompareChart({ data, prevLabel, currLabel }: {
  data: { name: string; current: number; previous: number }[];
  currLabel: string; prevLabel: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtRupee(v)} width={52} />
        <ReTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
        <Bar dataKey="current" name={currLabel} fill="#2dd4bf" radius={[4, 4, 0, 0]} />
        <Bar dataKey="previous" name={prevLabel} fill="#475569" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DonutChart({ data }: { data: TallyItem[] }) {
  if (!data.length) return <p className="text-xs text-slate-500 italic text-center py-8">No data</p>;
  const slices = data.slice(0, 6);
  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie data={slices} dataKey="count" nameKey="label" cx="50%" cy="50%"
          innerRadius={45} outerRadius={72} paddingAngle={2}>
          {slices.map((_, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <ReTooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} formatter={(v) => v.length > 14 ? v.slice(0, 14) + '…' : v} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function HBarChart({ data, color }: { data: TallyItem[]; color: string }) {
  if (!data.length) return <p className="text-xs text-slate-500 italic text-center py-8">No data</p>;
  const slices = data.slice(0, 6).map((d) => ({ name: d.label.length > 12 ? d.label.slice(0, 12) + '…' : d.label, count: d.count }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={slices} layout="vertical" margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
        <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
        <ReTooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="count" name="Count" fill={color} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Export helpers ─────────────────────────────────────────────────────────────

function buildExportUrl(period: Period, anchor: string, customStart: string, customEnd: string): string {
  const p = new URLSearchParams({ period });
  if (period === 'custom') {
    p.set('start', customStart);
    p.set('end', customEnd);
  } else {
    p.set('anchor', anchor);
  }
  return `/api/reports/export?${p.toString()}`;
}

async function exportPDF(ref: React.RefObject<HTMLDivElement | null>, label: string) {
  const { default: html2canvas } = await import('html2canvas');
  const { jsPDF } = await import('jspdf');

  if (!ref.current) return;
  const canvas = await html2canvas(ref.current, {
    backgroundColor: '#0f172a',
    scale: 1.5,
    useCORS: true,
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW  = pageW;
  const imgH  = (canvas.height * imgW) / canvas.width;

  let yPos = 0;
  while (yPos < imgH) {
    if (yPos > 0) pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, -yPos, imgW, imgH);
    yPos += pageH;
  }

  const filename = `zimedcare-report-${label.replace(/\s/g, '-').replace(/[^a-zA-Z0-9\-]/g, '')}.pdf`;
  pdf.save(filename);
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const [period, setPeriod]           = useState<Period>('monthly');
  const [anchor]                      = useState(todayIST);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd]     = useState('');
  const [data, setData]               = useState<ReportData | null>(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [exportOpen, setExportOpen]   = useState(false);
  const [pdfBusy, setPdfBusy]         = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (p: Period = period) => {
    if (p === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ period: p });
      if (p === 'custom') {
        params.set('start', customStart);
        params.set('end', customEnd);
      } else {
        params.set('anchor', anchor);
      }
      const res = await fetch(`/api/reports?${params.toString()}`);
      if (!res.ok) { const j = await res.json(); throw new Error(j.error ?? 'Failed'); }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [period, anchor, customStart, customEnd]);

  useEffect(() => {
    if (period !== 'custom') load(period);
  }, [period]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePeriod = (p: Period) => { setPeriod(p); };

  const applyCustom = () => {
    if (!customStart || !customEnd || customEnd < customStart) return;
    load('custom');
  };

  const handlePDF = async () => {
    if (!data) return;
    setPdfBusy(true);
    try { await exportPDF(printRef, data.period.label); }
    finally { setPdfBusy(false); setExportOpen(false); }
  };

  // Revenue compare chart data
  const revCompare = data ? [
    { name: 'Sales',   current: data.sales.revenue,   previous: data.sales.prevRevenue },
    { name: 'Rentals', current: data.rentals.revenue,  previous: data.rentals.prevRevenue },
    { name: 'Repairs', current: data.repairs.revenue,  previous: data.repairs.prevRevenue },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
            <FileBarChart2 className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Reports</h1>
            <p className="text-xs text-slate-400">
              {data ? `${data.period.label} vs ${data.period.prevLabel}` : 'Business performance overview'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Period switcher */}
          {(['weekly', 'monthly', 'yearly', 'custom'] as Period[]).map((p) => (
            <button key={p} onClick={() => handlePeriod(p)}
              className={`px-3 py-2 rounded-xl text-xs font-black capitalize transition-colors flex items-center gap-1.5 ${
                period === p
                  ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {p === 'custom' && <Calendar className="w-3 h-3" />}
              {p}
            </button>
          ))}

          <button onClick={() => load(period)} disabled={loading}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-40">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Export dropdown */}
          <div className="relative">
            <button onClick={() => setExportOpen((v) => !v)} disabled={!data || loading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition-colors disabled:opacity-40">
              Export <ChevronDown className="w-3 h-3" />
            </button>
            {exportOpen && data && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-20 overflow-hidden">
                <a
                  href={buildExportUrl(period, anchor, customStart, customEnd)}
                  download
                  onClick={() => setExportOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Export Excel
                </a>
                <button
                  onClick={handlePDF}
                  disabled={pdfBusy}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors disabled:opacity-50"
                >
                  <FileText className="w-4 h-4 text-rose-400" />
                  {pdfBusy ? 'Generating…' : 'Export PDF'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Custom date range bar */}
      {period === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 bg-slate-800/40 border border-slate-700 rounded-2xl px-5 py-4">
          <Calendar className="w-4 h-4 text-violet-400 shrink-0" />
          <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} max={customEnd || undefined}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-violet-500" />
          <span className="text-slate-500 text-xs font-bold">to</span>
          <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} min={customStart || undefined}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-violet-500" />
          <button onClick={applyCustom}
            disabled={!customStart || !customEnd || customEnd < customStart}
            className="px-5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-40 text-white text-xs font-black transition-colors">
            Apply
          </button>
        </div>
      )}

      {error && (
        <div className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">{error}</div>
      )}

      {loading && !data && (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-6 h-6 text-slate-500 animate-spin" />
        </div>
      )}

      {data && (
        <div ref={printRef} className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Revenue" value={fmtRupee(data.summary.totalRevenue)}
              icon={IndianRupee} color="bg-violet-500/15 text-violet-400"
              sub={`prev ${fmtRupee(data.summary.prevTotalRevenue)}`} />
            <KpiCard label="Orders" value={String(data.summary.orderCount)}
              icon={ShoppingBag} color="bg-teal-500/15 text-teal-400"
              sub={`${fmtRupee(data.sales.revenue)} revenue`} />
            <KpiCard label="Rentals" value={String(data.summary.rentalCount)}
              icon={Sparkles} color="bg-amber-500/15 text-amber-400"
              sub={`${fmtRupee(data.rentals.revenue)} revenue`} />
            <KpiCard label="Repairs" value={String(data.summary.repairCount)}
              icon={Wrench} color="bg-rose-500/15 text-rose-400"
              sub={`${fmtRupee(data.repairs.revenue)} revenue`} />
          </div>

          {/* Revenue comparison chart */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-6">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-4">Revenue Comparison</div>
            <RevenueCompareChart data={revCompare} currLabel={data.period.label} prevLabel={data.period.prevLabel} />
          </div>

          {/* Sales section */}
          <SectionWrap title="Sales" icon={ShoppingBag} iconColor="bg-teal-500/15 text-teal-400">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Revenue', val: fmtRupee(data.sales.revenue), sub: `prev ${fmtRupee(data.sales.prevRevenue)}` },
                { label: 'Orders', val: String(data.sales.count), sub: `prev ${data.sales.prevCount}` },
                { label: 'Paid Orders', val: String(data.sales.paidCount), sub: `of ${data.sales.count} total` },
                { label: 'Avg Order Value', val: fmtRupee(data.sales.avgOrderValue), sub: 'paid only' },
              ].map(({ label, val, sub }) => (
                <div key={label} className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">{label}</div>
                  <div className="text-xl font-black text-white">{val}</div>
                  <div className="text-[11px] text-slate-500">{sub}</div>
                </div>
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SubSection title="Payment Status">
                <DonutChart data={data.sales.byPaymentStatus} />
              </SubSection>
              <SubSection title="Order Status">
                <DonutChart data={data.sales.byStatus} />
              </SubSection>
            </div>

            {/* Breakdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SubSection title="By Order Status"><TallyTable rows={data.sales.byStatus} /></SubSection>
              <SubSection title="By Payment Status"><TallyTable rows={data.sales.byPaymentStatus} /></SubSection>
              {data.sales.byPaymentMethod.length > 0 && (
                <SubSection title="By Payment Method"><TallyTable rows={data.sales.byPaymentMethod} /></SubSection>
              )}
            </div>

            {data.sales.topProducts.length > 0 && (
              <SubSection title="Top Products (by units)">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-700">
                        <th className="text-left pb-2 font-extrabold uppercase tracking-wide">Product</th>
                        <th className="text-right pb-2 font-extrabold uppercase tracking-wide">Units</th>
                        <th className="text-right pb-2 font-extrabold uppercase tracking-wide">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {data.sales.topProducts.map((p) => (
                        <tr key={p.name}>
                          <td className="py-2 text-slate-200 max-w-xs truncate pr-4">{p.name}</td>
                          <td className="py-2 text-right text-slate-300 font-bold">{p.units}</td>
                          <td className="py-2 text-right text-teal-400 font-bold">{fmtRupee(p.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SubSection>
            )}
          </SectionWrap>

          {/* Rentals section */}
          <SectionWrap title="Rentals" icon={Sparkles} iconColor="bg-amber-500/15 text-amber-400">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Revenue', val: fmtRupee(data.rentals.revenue), sub: `prev ${fmtRupee(data.rentals.prevRevenue)}` },
                { label: 'Rentals', val: String(data.rentals.count), sub: `prev ${data.rentals.prevCount}` },
                { label: 'Currently Active', val: String(data.rentals.activeCount), sub: 'in this period' },
              ].map(({ label, val, sub }) => (
                <div key={label} className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">{label}</div>
                  <div className="text-xl font-black text-white">{val}</div>
                  <div className="text-[11px] text-slate-500">{sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SubSection title="Status Breakdown">
                <DonutChart data={data.rentals.byStatus} />
              </SubSection>
              <SubSection title="By Product">
                <HBarChart data={data.rentals.byProduct} color="#f59e0b" />
              </SubSection>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SubSection title="By Status"><TallyTable rows={data.rentals.byStatus} /></SubSection>
              <SubSection title="By Product"><TallyTable rows={data.rentals.byProduct} /></SubSection>
            </div>
          </SectionWrap>

          {/* Repairs section */}
          <SectionWrap title="Repairs & Servicing" icon={Wrench} iconColor="bg-rose-500/15 text-rose-400">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Revenue', val: fmtRupee(data.repairs.revenue), sub: `prev ${fmtRupee(data.repairs.prevRevenue)}` },
                { label: 'Repairs', val: String(data.repairs.count), sub: `prev ${data.repairs.prevCount}` },
                { label: 'Completed', val: String(data.repairs.completedCount), sub: `of ${data.repairs.count} total` },
              ].map(({ label, val, sub }) => (
                <div key={label} className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">{label}</div>
                  <div className="text-xl font-black text-white">{val}</div>
                  <div className="text-[11px] text-slate-500">{sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SubSection title="Status Breakdown">
                <DonutChart data={data.repairs.byStatus} />
              </SubSection>
              <SubSection title="By City">
                <HBarChart data={data.repairs.byCity} color="#f43f5e" />
              </SubSection>
              <SubSection title="By Equipment Type">
                <DonutChart data={data.repairs.byEquipmentType} />
              </SubSection>
              <SubSection title="By Service Type">
                <HBarChart data={data.repairs.byServiceType} color="#a78bfa" />
              </SubSection>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SubSection title="By Status"><TallyTable rows={data.repairs.byStatus} /></SubSection>
              <SubSection title="By Service Type"><TallyTable rows={data.repairs.byServiceType} /></SubSection>
              <SubSection title="By Equipment Type"><TallyTable rows={data.repairs.byEquipmentType} /></SubSection>
              <SubSection title="By Brand"><TallyTable rows={data.repairs.byBrand} /></SubSection>
              <SubSection title="By City"><TallyTable rows={data.repairs.byCity} /></SubSection>
            </div>
          </SectionWrap>
        </div>
      )}

      {/* Close export dropdown on outside click */}
      {exportOpen && <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />}
    </div>
  );
}
