'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  DollarSign,
  Package,
  Sparkles,
  ShoppingBag,
  Truck,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Plus,
  BookOpen,
} from 'lucide-react';
import { Order, RentalRecord, Product, RepairRequest } from '@/types';
import { OrderService, RentalService, ProductService, BlogService, RepairService } from '@/services';
import { BarChart, DonutChart, type BarDatum } from '@/components/admin/Charts';

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [publishedArticles, setPublishedArticles] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [ord, ren, pro, posts, rep] = await Promise.all([
        OrderService.getAll(),
        RentalService.getAll(),
        ProductService.getAll(),
        BlogService.getAll(),
        RepairService.getAll(),
      ]);
      setOrders(ord);
      setRentals(ren);
      setProducts(pro);
      setRepairs(rep);
      setPublishedArticles(posts.filter((p) => p.status === 'published').length);
      setLoading(false);
    }
    load();
  }, []);

  // Orders that count toward revenue — exclude cancelled, returned, and refunded
  const activeOrders = orders.filter(
    (o) =>
      o.status !== 'Cancelled' &&
      o.status !== 'Returned' &&
      o.status !== 'Refunded' &&
      o.paymentStatus !== 'refunded',
  );

  // ---- Revenue: Sales ----
  const salesTotal = activeOrders.reduce((sum, o) => sum + (o.totalAmount ?? o.total ?? 0), 0);
  const salesPaid = activeOrders
    .filter((o) => String(o.paymentStatus).toLowerCase() === 'paid' || o.paymentLinkStatus === 'Paid')
    .reduce((sum, o) => sum + (o.totalAmount ?? o.total ?? 0), 0);
  const salesPending = activeOrders
    .filter((o) => String(o.paymentStatus).toLowerCase() === 'pending')
    .reduce((sum, o) => sum + (o.totalAmount ?? o.total ?? 0), 0);
  const salesProfit = activeOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s, item) =>
        item.mrp != null ? s + (item.unitPrice - item.mrp) * item.quantity : s, 0),
    0,
  );

  // ---- Revenue: Rentals ----
  const rentalTotal = rentals
    .filter((r) => r.rentalPaymentStatus !== 'Cancelled')
    .reduce((sum, r) => sum + (r.totalAmount ?? 0), 0);
  const rentalPaid = rentals
    .filter((r) => r.rentalPaymentStatus === 'Paid' && r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (r.totalAmount ?? 0), 0);
  const rentalPending = rentals
    .filter((r) => {
      const ps = r.rentalPaymentStatus ?? 'Pending';
      return (ps === 'Pending' || ps === 'Link Sent' || ps === 'Failed') && r.status !== 'Cancelled';
    })
    .reduce((sum, r) => sum + (r.totalAmount ?? 0), 0);

  // ---- Revenue: Repairs ----
  const repairTotal = repairs
    .filter((r) => r.repairPaymentStatus !== 'Cancelled' && r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (r.finalCost ?? r.estimatedCost ?? 0), 0);
  const repairPaid = repairs
    .filter((r) => r.repairPaymentStatus === 'Paid' && r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (r.paymentAmount ?? r.finalCost ?? r.estimatedCost ?? 0), 0);
  const repairPending = repairs
    .filter((r) => {
      const ps = r.repairPaymentStatus ?? 'Pending';
      return (ps === 'Pending' || ps === 'Link Sent' || ps === 'Failed') && r.status !== 'Cancelled';
    })
    .reduce((sum, r) => sum + (r.finalCost ?? r.estimatedCost ?? 0), 0);

  const totalRevenue = salesTotal + rentalTotal + repairTotal;
  const totalPaid = salesPaid + rentalPaid + repairPaid;
  const totalPending = salesPending + rentalPending + repairPending;

  const completedRentals = rentals.filter((r) => r.status === 'Completed' || r.status === 'Returned');
  const completedRentalRevenue = completedRentals.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

  const activeRentals = rentals.filter((r) => r.status === 'Active');
  const TERMINAL = new Set(['Completed', 'Returned', 'Cancelled']);
  const sevenDaysFromNow = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const expiringSoonRentals = rentals.filter((r) => {
    if (TERMINAL.has(r.status)) return false;
    const end = new Date(r.endDate).getTime();
    return !Number.isNaN(end) && end <= sevenDaysFromNow;
  });
  const pendingDeliveries = orders.filter((o) => o.status === 'Confirmed' || o.status === 'Pending');

  // Order fulfillment rate — delivered/completed as a share of all orders.
  const fulfilledOrders = orders.filter(
    (o) => o.status === 'Delivered' || o.status === 'Completed'
  ).length;
  const fulfillmentRate = orders.length ? Math.round((fulfilledOrders / orders.length) * 100) : 0;

  // Low stock products
  const lowStockProducts = products.filter((p) => p.inventory.quantity <= 3);

  // Fleet utilization — units actively rented out as a share of rentable
  // capacity (active rentals + available rental-enabled stock).
  const rentableStock = products
    .filter((p) => p.rental.enabled)
    .reduce((sum, p) => sum + p.inventory.quantity, 0);
  const rentedUnits = activeRentals.length;
  const utilizationRate =
    rentedUnits + rentableStock > 0
      ? Math.round((rentedUnits / (rentedUnits + rentableStock)) * 100)
      : 0;

  // Revenue trend — group order totals into the last 6 month buckets
  const monthlyRevenue: BarDatum[] = (() => {
    const now = new Date();
    const buckets: { key: string; label: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleString('en-IN', { month: 'short' }),
        value: 0,
      });
    }
    for (const o of activeOrders) {
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = buckets.find((b) => b.key === key);
      if (bucket) bucket.value += o.totalAmount ?? o.total ?? 0;
    }
    return buckets.map(({ label, value }) => ({ label, value }));
  })();

  // Orders by status for the donut
  const statusColors: Record<string, string> = {
    Delivered: '#10b981',
    Completed: '#14b8a6',
    Dispatched: '#0ea5e9',
    Confirmed: '#f59e0b',
    Pending: '#f59e0b',
    Cancelled: '#f43f5e',
  };
  const statusSegments = (() => {
    const counts = new Map<string, number>();
    for (const o of orders) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({ label, value, color: statusColors[label] ?? '#64748b' }));
  })();

  return (
    <div className="space-y-8">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Executive Healthcare Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time medical fleet telemetry, rental cash flows, and patient order logistics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Medical Equipment
          </Link>
          <Link
            href="/admin/rentals"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors border border-slate-700"
          >
            <Sparkles className="w-4 h-4 text-teal-400" /> Dispatch Rental
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue with Paid/Pending split */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </div>
          <div className="pt-2 border-t border-slate-900 text-[11px] space-y-0.5">
            <div className="flex justify-between">
              <span className="text-emerald-400">✓ Collected</span>
              <strong className="text-emerald-400">₹{totalPaid.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-400">⏳ Pending</span>
              <strong className="text-amber-400">₹{totalPending.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between text-slate-500 text-[10px] pt-0.5 border-t border-slate-900">
              <span>Rentals completed ({completedRentals.length})</span>
              <span>₹{completedRentalRevenue.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Active Rentals */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Active Rentals
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{activeRentals.length} Units</div>
          <div className="pt-2 border-t border-slate-900 text-[11px] text-slate-400 flex justify-between">
            <span>
              Expiring Soon: <strong className="text-amber-400">{expiringSoonRentals.length}</strong>
            </span>
            <span>
              Total: <strong className="text-white">{rentals.length}</strong>
            </span>
          </div>
        </div>

        {/* Total Orders & Pending */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Sales Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{orders.length}</div>
          <div className="pt-2 border-t border-slate-900 text-[11px] text-slate-400 flex justify-between">
            <span>
              Pending Dispatch: <strong className="text-amber-400">{pendingDeliveries.length}</strong>
            </span>
            <span className="text-emerald-400 font-semibold">{fulfillmentRate}% Fulfilled</span>
          </div>
        </div>

        {/* Utilization Rate */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Fleet Utilization
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{utilizationRate}%</div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-teal-400 h-full rounded-full" style={{ width: `${utilizationRate}%` }} />
          </div>
        </div>
      </div>

      {/* Revenue Breakdown: Sales / Rentals / Repairs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Sales */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">₹{salesTotal.toLocaleString('en-IN')}</div>
          <div className="pt-2 border-t border-slate-900 text-[11px] space-y-1">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Paid
              </span>
              <strong className="text-emerald-400">₹{salesPaid.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Pending
              </span>
              <strong className="text-amber-400">₹{salesPending.toLocaleString('en-IN')}</strong>
            </div>
            <div className="pt-1">
              <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden flex">
                {salesTotal > 0 && (
                  <>
                    <div className="bg-emerald-500 h-full" style={{ width: `${Math.round((salesPaid / salesTotal) * 100)}%` }} />
                    <div className="bg-amber-500 h-full" style={{ width: `${Math.round((salesPending / salesTotal) * 100)}%` }} />
                  </>
                )}
              </div>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-900">
              <span className="flex items-center gap-1 text-violet-400">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 inline-block" /> Profit
              </span>
              <strong className={salesProfit >= 0 ? 'text-violet-400' : 'text-rose-400'}>
                {salesProfit >= 0 ? '+' : ''}₹{salesProfit.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
        </div>

        {/* Rentals */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rentals</span>
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">₹{rentalTotal.toLocaleString('en-IN')}</div>
          <div className="pt-2 border-t border-slate-900 text-[11px] space-y-1">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Paid
              </span>
              <strong className="text-emerald-400">₹{rentalPaid.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Pending
              </span>
              <strong className="text-amber-400">₹{rentalPending.toLocaleString('en-IN')}</strong>
            </div>
            <div className="pt-1">
              <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden flex">
                {rentalTotal > 0 && (
                  <>
                    <div className="bg-emerald-500 h-full" style={{ width: `${Math.round((rentalPaid / rentalTotal) * 100)}%` }} />
                    <div className="bg-amber-500 h-full" style={{ width: `${Math.round((rentalPending / rentalTotal) * 100)}%` }} />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Repairs */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Repairs</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">₹{repairTotal.toLocaleString('en-IN')}</div>
          <div className="pt-2 border-t border-slate-900 text-[11px] space-y-1">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Paid
              </span>
              <strong className="text-emerald-400">₹{repairPaid.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Pending
              </span>
              <strong className="text-amber-400">₹{repairPending.toLocaleString('en-IN')}</strong>
            </div>
            <div className="pt-1">
              <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden flex">
                {repairTotal > 0 && (
                  <>
                    <div className="bg-emerald-500 h-full" style={{ width: `${Math.round((repairPaid / repairTotal) * 100)}%` }} />
                    <div className="bg-amber-500 h-full" style={{ width: `${Math.round((repairPending / repairTotal) * 100)}%` }} />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts: Revenue trend + Order status mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-400" />
              Revenue Trend (6 months)
            </h2>
            <span className="text-[11px] text-slate-500">Booked order value</span>
          </div>
          <BarChart data={monthlyRevenue} formatValue={(v) => `₹${v.toLocaleString('en-IN')}`} />
        </div>

        <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-white flex items-center gap-2 mb-6">
            <ShoppingBag className="w-4 h-4 text-teal-400" />
            Order Status Mix
          </h2>
          {statusSegments.length > 0 ? (
            <DonutChart segments={statusSegments} centerLabel="Orders" centerValue={String(orders.length)} />
          ) : (
            <p className="text-xs text-slate-500">No orders yet.</p>
          )}
        </div>
      </div>

      {/* Middle Section: Recent Orders & Rental Fleet Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders Table */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-teal-400" />
              Recent Patient Equipment Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1"
            >
              View All Orders <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="pb-3">Order #</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Equipment</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Total</th>
                  <th className="pb-3">Profit</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/50">
                    <td className="py-3 font-mono font-bold text-white">{order.orderNumber}</td>
                    <td className="py-3 text-slate-300">{order.customerName}</td>
                    <td className="py-3 text-slate-400 max-w-[150px] truncate">
                      {order.items.map((i) => i.productName).join(', ')}
                    </td>
                    <td className="py-3">
                      {order.items.some((i) => i.orderType === 'rent') ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                          Rental
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                          Purchase
                        </span>
                      )}
                    </td>
                    <td className="py-3 font-bold text-white">
                      ₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3">
                      {(() => {
                        const p = order.items.reduce((s, item) =>
                          item.mrp != null ? s + (item.unitPrice - item.mrp) * item.quantity : s, 0);
                        if (p === 0) return <span className="text-slate-600">—</span>;
                        return (
                          <span className={`font-bold text-[11px] ${p >= 0 ? 'text-violet-400' : 'text-rose-400'}`}>
                            {p >= 0 ? '+' : ''}₹{p.toLocaleString('en-IN')}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          order.status === 'Delivered'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : order.status === 'Dispatched'
                            ? 'bg-sky-500/10 text-sky-400'
                            : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Inventory & Operational Warnings */}
        <div className="lg:col-span-4 space-y-6">
          {/* Low Stock Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Critical Inventory Stock
              </h2>
              <span className="text-[11px] font-bold text-amber-400">
                {lowStockProducts.length} alert(s)
              </span>
            </div>

            <div className="space-y-3">
              {lowStockProducts.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-bold text-white truncate">{p.name}</div>
                    <div className="text-[10px] text-slate-400">{p.brand} • SKU: {p.sku}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      {p.inventory.quantity} in stock
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Link
              href="/admin/products"
              className="block text-center py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 transition-colors"
            >
              Reorder or Adjust Stock Levels
            </Link>
          </div>

          {/* Blog / SEO Reminder */}
          <div className="bg-slate-950 border border-teal-800/50 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-400" />
                SEO Content
              </h2>
              <span className="text-[11px] font-bold text-teal-400">
                {publishedArticles} published
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Google rewards sites that publish regularly. Aim for <strong className="text-white">1 article every 2 weeks</strong> to build topical authority for medical equipment searches.
            </p>

            <div className="p-3 rounded-xl bg-teal-900/20 border border-teal-800/40 text-xs text-teal-300 space-y-1">
              <div className="font-bold text-teal-200">Article ideas:</div>
              <ul className="space-y-0.5 text-teal-400">
                <li>• Hospital bed types for home care</li>
                <li>• Wheelchair selection guide India</li>
                <li>• Post-surgery home equipment checklist</li>
              </ul>
            </div>

            <Link
              href="/admin/blog/new"
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Write New Article
            </Link>
          </div>

          {/* Rentals Expiring Soon */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Rentals Expiring Soon
              </h2>
              <span className="text-[11px] font-bold text-amber-400">
                {expiringSoonRentals.length} due
              </span>
            </div>

            {expiringSoonRentals.length > 0 ? (
              <div className="space-y-3">
                {expiringSoonRentals.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-white truncate">{r.productName}</div>
                      <div className="text-[10px] text-slate-400 truncate">{r.customerName}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        Ends {new Date(r.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No rentals expiring soon.</p>
            )}

            <Link
              href="/admin/rentals"
              className="block text-center py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 transition-colors"
            >
              Manage Rental Fleet
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
