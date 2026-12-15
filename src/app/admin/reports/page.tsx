'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileBarChart2,
  TrendingUp,
  TrendingDown,
  Minus,
  ShoppingBag,
  Sparkles,
  Wrench,
  RefreshCw,
  IndianRupee,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────────

interface TallyItem { label: string; count: number }
interface TopProduct { name: string; units: number; revenue: number }

interface SalesSection {
  count: number; prevCount: number;
  revenue: number; prevRevenue: number;
  paidCount: number; avgOrderValue: number;
  byStatus: TallyItem[]; byPaymentStatus: TallyItem[];
  byPaymentMethod: TallyItem[]; topProducts: TopProduct[];
}

interface RentalsSection {
  count: number; prevCount: number;
  revenue: number; prevRevenue: number;
  activeCount: number;
  byStatus: TallyItem[]; byProduct: TallyItem[];
}

interface RepairsSection {
  count: number; prevCount: number;
  revenue: number; prevRevenue: number;
  completedCount: number;
  byStatus: TallyItem[]; byServiceType: TallyItem[];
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
  sales: SalesSection;
  rentals: RentalsSection;
  repairs: RepairsSection;
}

type Period = 'weekly' | 'monthly' | 'yearly';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function pct(curr: number, prev: number): number | null {
  if (prev === 0) return null;
  return Math.round(((curr - prev) / prev) * 100);
}

function Delta({ curr, prev }: { curr: number; prev: number }) {
  const change = pct(curr, prev);
  if (change === null) return <span className="text-slate-500 text-[11px]">—</span>;
  if (change > 0) return (
    <span className="inline-flex items-center gap-0.5 text-emerald-400 text-[11px] font-bold">
      <TrendingUp className="w-3 h-3" /> +{change}%
    </span>
  );
  if (change < 0) return (
    <span className="inline-flex items-center gap-0.5 text-rose-400 text-[11px] font-bold">
      <TrendingDown className="w-3 h-3" /> {change}%
    </span>
  );
  return <span className="inline-flex items-center gap-0.5 text-slate-400 text-[11px]"><Minus className="w-3 h-3" /> 0%</span>;
}

function SummaryCard({ label, value, prev, icon: Icon, color }: {
  label: string; value: number; prev: number;
  icon: React.ElementType; color: string;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{label}</span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-2xl font-black text-white">₹{fmt(value)}</div>
      <div className="flex items-center gap-2">
        <Delta curr={value} prev={prev} />
        <span className="text-[11px] text-slate-500">vs prev</span>
      </div>
    </div>
  );
}

function CountCard({ label, value, prev, icon: Icon, color, sub }: {
  label: string; value: number; prev: number;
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
        <Delta curr={value} prev={prev} />
        {sub && <span className="text-[11px] text-slate-500">{sub}</span>}
      </div>
    </div>
  );
}

function TallyTable({ rows, label = 'Category' }: { rows: TallyItem[]; label?: string }) {
  if (!rows.length) return <p className="text-xs text-slate-500 italic">No data</p>;
  const max = rows[0].count;
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <div className="w-32 shrink-0 text-xs text-slate-300 truncate" title={r.label}>{r.label || '(blank)'}</div>
          <div className="flex-1 bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-500/60"
              style={{ width: `${(r.count / max) * 100}%` }}
            />
          </div>
          <div className="w-6 text-right text-xs font-bold text-slate-400 shrink-0">{r.count}</div>
        </div>
      ))}
    </div>
  );
}

function Section({ title, icon: Icon, iconColor, children }: {
  title: string; icon: React.ElementType; iconColor: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-6 space-y-5">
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

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{title}</div>
      {children}
    </div>
  );
}

// ── Today's IST date as YYYY-MM-DD ─────────────────────────────────────────────
function todayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>('monthly');
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/reports?period=${period}&anchor=${todayIST()}`);
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error ?? 'Failed to load');
      }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { load(); }, [load]);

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

        <div className="flex items-center gap-2">
          {(['weekly', 'monthly', 'yearly'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-xs font-black capitalize transition-colors ${
                period === p
                  ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={load}
            disabled={loading}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">{error}</div>
      )}

      {loading && !data && (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-6 h-6 text-slate-500 animate-spin" />
        </div>
      )}

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              label="Total Revenue"
              value={data.summary.totalRevenue}
              prev={data.summary.prevTotalRevenue}
              icon={IndianRupee}
              color="bg-violet-500/15 text-violet-400"
            />
            <CountCard
              label="Orders"
              value={data.summary.orderCount}
              prev={data.summary.prevOrderCount}
              icon={ShoppingBag}
              color="bg-teal-500/15 text-teal-400"
              sub={`₹${fmt(data.sales.revenue)} revenue`}
            />
            <CountCard
              label="Rentals"
              value={data.summary.rentalCount}
              prev={data.summary.prevRentalCount}
              icon={Sparkles}
              color="bg-amber-500/15 text-amber-400"
              sub={`₹${fmt(data.rentals.revenue)} revenue`}
            />
            <CountCard
              label="Repairs"
              value={data.summary.repairCount}
              prev={data.summary.prevRepairCount}
              icon={Wrench}
              color="bg-rose-500/15 text-rose-400"
              sub={`₹${fmt(data.repairs.revenue)} revenue`}
            />
          </div>

          {/* Sales section */}
          <Section title="Sales" icon={ShoppingBag} iconColor="bg-teal-500/15 text-teal-400">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Revenue</div>
                <div className="text-xl font-black text-white">₹{fmt(data.sales.revenue)}</div>
                <Delta curr={data.sales.revenue} prev={data.sales.prevRevenue} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Orders</div>
                <div className="text-xl font-black text-white">{data.sales.count}</div>
                <Delta curr={data.sales.count} prev={data.sales.prevCount} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Paid Orders</div>
                <div className="text-xl font-black text-white">{data.sales.paidCount}</div>
                <span className="text-[11px] text-slate-500">of {data.sales.count} total</span>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Avg Order Value</div>
                <div className="text-xl font-black text-white">₹{fmt(data.sales.avgOrderValue)}</div>
                <span className="text-[11px] text-slate-500">paid orders only</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SubSection title="By Order Status">
                <TallyTable rows={data.sales.byStatus} />
              </SubSection>
              <SubSection title="By Payment Status">
                <TallyTable rows={data.sales.byPaymentStatus} />
              </SubSection>
              {data.sales.byPaymentMethod.length > 0 && (
                <SubSection title="By Payment Method">
                  <TallyTable rows={data.sales.byPaymentMethod} />
                </SubSection>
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
                          <td className="py-2 text-right text-teal-400 font-bold">₹{fmt(p.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SubSection>
            )}
          </Section>

          {/* Rentals section */}
          <Section title="Rentals" icon={Sparkles} iconColor="bg-amber-500/15 text-amber-400">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Revenue</div>
                <div className="text-xl font-black text-white">₹{fmt(data.rentals.revenue)}</div>
                <Delta curr={data.rentals.revenue} prev={data.rentals.prevRevenue} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Rentals</div>
                <div className="text-xl font-black text-white">{data.rentals.count}</div>
                <Delta curr={data.rentals.count} prev={data.rentals.prevCount} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Currently Active</div>
                <div className="text-xl font-black text-white">{data.rentals.activeCount}</div>
                <span className="text-[11px] text-slate-500">in this period</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SubSection title="By Status">
                <TallyTable rows={data.rentals.byStatus} />
              </SubSection>
              <SubSection title="By Product">
                <TallyTable rows={data.rentals.byProduct} />
              </SubSection>
            </div>
          </Section>

          {/* Repairs section */}
          <Section title="Repairs & Servicing" icon={Wrench} iconColor="bg-rose-500/15 text-rose-400">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Revenue</div>
                <div className="text-xl font-black text-white">₹{fmt(data.repairs.revenue)}</div>
                <Delta curr={data.repairs.revenue} prev={data.repairs.prevRevenue} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Repairs</div>
                <div className="text-xl font-black text-white">{data.repairs.count}</div>
                <Delta curr={data.repairs.count} prev={data.repairs.prevCount} />
              </div>
              <div className="bg-slate-900/60 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wide">Completed</div>
                <div className="text-xl font-black text-white">{data.repairs.completedCount}</div>
                <span className="text-[11px] text-slate-500">of {data.repairs.count} total</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SubSection title="By Status">
                <TallyTable rows={data.repairs.byStatus} />
              </SubSection>
              <SubSection title="By Service Type">
                <TallyTable rows={data.repairs.byServiceType} />
              </SubSection>
              <SubSection title="By Equipment Type">
                <TallyTable rows={data.repairs.byEquipmentType} />
              </SubSection>
              <SubSection title="By Brand">
                <TallyTable rows={data.repairs.byBrand} />
              </SubSection>
              <SubSection title="By City">
                <TallyTable rows={data.repairs.byCity} />
              </SubSection>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
