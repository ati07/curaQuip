'use client';

import React, { useEffect, useState } from 'react';
import { BarChart2, Users, Phone, Wrench, MapPin, Package, TrendingUp } from 'lucide-react';
import type { Enquiry } from '@/types';
import { CMSService } from '@/services';

interface BreakdownEntry { label: string; count: number }

function tally(items: string[]): BreakdownEntry[] {
  const map = new Map<string, number>();
  for (const v of items) {
    if (v) map.set(v, (map.get(v) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({ label, count }));
}

function BreakdownCard({ title, icon: Icon, rows, total }: { title: string; icon: React.ElementType; rows: BreakdownEntry[]; total: number }) {
  if (rows.length === 0) return null;
  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-teal-400" />
        <span className="text-sm font-bold text-white">{title}</span>
      </div>
      <div className="space-y-2">
        {rows.map(({ label, count }) => {
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={label}>
              <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                <span className="truncate max-w-[70%]">{label}</span>
                <span className="font-bold text-white">{count} <span className="text-slate-500 font-normal">({pct}%)</span></span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-700 overflow-hidden">
                <div className="h-full rounded-full bg-teal-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    CMSService.getEnquiries().then(setEnquiries).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500" />
      </div>
    );
  }

  const total = enquiries.length;
  const thisMonth = enquiries.filter((e) => {
    const d = new Date(e.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const newCount = enquiries.filter((e) => e.status === 'New').length;
  const resolvedCount = enquiries.filter((e) => e.status === 'Resolved').length;

  const byCity = tally(enquiries.map((e) => e.city ?? '').filter(Boolean));
  const byService = tally(enquiries.map((e) =>
    e.serviceType === 'service_repair' ? 'Service & Repair' : e.serviceType === 'rental' ? 'Rental' : e.type
  ));
  const byCategory = tally(enquiries.map((e) => e.equipmentCategory ?? '').filter(Boolean));
  const byStatus = tally(enquiries.map((e) => e.status));

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <BarChart2 className="w-6 h-6 text-teal-400" />
        <h1 className="text-xl font-black text-white">Lead Analytics</h1>
      </div>
      <p className="text-xs text-slate-400">Enquiry breakdowns from the contact form. Use these to understand which cities, services and equipment categories generate the most leads.</p>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Enquiries', value: total, icon: Users },
          { label: 'This Month', value: thisMonth, icon: TrendingUp },
          { label: 'New (Unread)', value: newCount, icon: Phone },
          { label: 'Resolved', value: resolvedCount, icon: Wrench },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-slate-900 border border-slate-700/60 rounded-2xl p-4 text-center">
            <Icon className="w-5 h-5 text-teal-400 mx-auto mb-1" />
            <div className="text-2xl font-black text-white">{value}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <BreakdownCard title="Leads by City" icon={MapPin} rows={byCity} total={total} />
        <BreakdownCard title="Leads by Service Type" icon={Wrench} rows={byService} total={total} />
        <BreakdownCard title="Leads by Equipment Category" icon={Package} rows={byCategory} total={total} />
        <BreakdownCard title="Leads by Status" icon={BarChart2} rows={byStatus} total={total} />
      </div>

      {total === 0 && (
        <div className="text-center py-16 text-slate-500 text-sm">
          No enquiries yet. Leads from the contact form will appear here.
        </div>
      )}
    </div>
  );
}
