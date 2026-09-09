'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, CreditCard, IndianRupee, Clock, RotateCcw } from 'lucide-react';
import type { Order, PaymentStatus } from '@/types';
import { OrderService } from '@/services';

function normalizeStatus(s: PaymentStatus): 'paid' | 'pending' | 'refunded' | 'failed' {
  const v = String(s).toLowerCase();
  if (v === 'paid') return 'paid';
  if (v === 'refunded') return 'refunded';
  if (v === 'failed') return 'failed';
  return 'pending';
}

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-400',
  pending: 'bg-amber-500/10 text-amber-400',
  refunded: 'bg-sky-500/10 text-sky-400',
  failed: 'bg-rose-500/15 text-rose-400',
};

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'paid' | 'pending' | 'refunded' | 'failed'>('all');

  useEffect(() => {
    OrderService.getAll()
      .then((o) => setOrders(o.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))))
      .finally(() => setLoading(false));
  }, []);

  const totals = useMemo(() => {
    let collected = 0;
    let pending = 0;
    let refunded = 0;
    for (const o of orders) {
      const st = normalizeStatus(o.paymentStatus);
      const amt = o.total || o.totalAmount || 0;
      if (st === 'paid') collected += amt;
      else if (st === 'pending') pending += amt;
      else if (st === 'refunded') refunded += amt;
    }
    return { collected, pending, refunded };
  }, [orders]);

  const filtered = orders.filter((o) => {
    if (filter !== 'all' && normalizeStatus(o.paymentStatus) !== filter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Payments</h1>
        <p className="text-xs text-slate-400 mt-1">
          Transaction ledger derived from orders. Raw card details are never stored.
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard icon={<IndianRupee className="w-4 h-4" />} label="Collected" value={inr(totals.collected)} tone="emerald" />
        <SummaryCard icon={<Clock className="w-4 h-4" />} label="Pending" value={inr(totals.pending)} tone="amber" />
        <SummaryCard icon={<RotateCcw className="w-4 h-4" />} label="Refunded" value={inr(totals.refunded)} tone="sky" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <input
            type="search"
            placeholder="Search by order # or customer…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
        >
          <option value="all">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Method</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {filtered.map((o) => {
                const st = normalizeStatus(o.paymentStatus);
                return (
                  <tr key={o.id} className="hover:bg-slate-900/50">
                    <td className="p-4">
                      <Link href={`/admin/orders`} className="font-mono font-bold text-white hover:text-teal-400">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="p-4 text-slate-300">{o.customerName}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 text-slate-400">
                        <CreditCard className="w-3.5 h-3.5" />
                        {String(o.paymentMethod).toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500">{o.createdAt}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold capitalize ${STATUS_STYLES[st]}`}>
                        {st}
                      </span>
                    </td>
                    <td className="p-4 text-right font-bold text-white">{inr(o.total || o.totalAmount || 0)}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: 'emerald' | 'amber' | 'sky';
}) {
  const toneCls = {
    emerald: 'text-emerald-400 bg-emerald-500/10',
    amber: 'text-amber-400 bg-amber-500/10',
    sky: 'text-sky-400 bg-sky-500/10',
  }[tone];
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${toneCls}`}>{icon}</div>
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="text-xs text-slate-500 font-semibold">{label}</div>
    </div>
  );
}
