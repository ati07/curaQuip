'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Eye,
  X,
  MapPin,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { Customer, Order, RentalRecord } from '@/types';
import { CustomerService, OrderService, RentalService } from '@/services';

export default function AdminCustomersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [cust, ord, ren] = await Promise.all([
        CustomerService.getAll(),
        OrderService.getAll(),
        RentalService.getAll(),
      ]);
      setCustomers(cust);
      setOrders(ord);
      setRentals(ren);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = customers.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
          <Users className="w-6 h-6 text-teal-400" />
          Patient &amp; Hospital Customer Directory
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Review patient contacts, verified delivery locations, and rental transaction history.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative">
          <input
            type="search"
            placeholder="Search by Patient Name, Email, or Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
              <th className="p-4">Customer Name</th>
              <th className="p-4">Contact Info</th>
              <th className="p-4">Primary Delivery City</th>
              <th className="p-4">Orders Placed</th>
              <th className="p-4">Active Leases</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {filtered.map((cust) => {
              const primaryAddr = cust.addresses[0];
              const customerOrders = orders.filter((o) => o.customerEmail === cust.email);
              const customerRentals = rentals.filter((r) => r.customerName === cust.name);

              return (
                <tr key={cust.id} className="hover:bg-slate-900/50">
                  <td className="p-4">
                    <div className="font-bold text-white flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-black text-xs">
                        {cust.name.charAt(0)}
                      </div>
                      <span>{cust.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-300">
                    <div>{cust.email}</div>
                    <div className="text-[10px] text-slate-500">{cust.phone}</div>
                  </td>
                  <td className="p-4 text-slate-400">
                    {primaryAddr ? `${primaryAddr.city}, ${primaryAddr.state}` : 'Bangalore, KA'}
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-white">
                      {customerOrders.length || cust.totalOrders || 1} orders
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400">
                      {customerRentals.length || cust.activeRentals || 0} active
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(cust)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 transition-colors"
                      title="View customer file"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-white">Patient Record</h2>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-lg text-white">{selectedCustomer.name}</div>
                <div className="text-slate-400">{selectedCustomer.email}</div>
                <div className="text-slate-400">{selectedCustomer.phone}</div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Registered: {selectedCustomer.createdAt} • Status: {selectedCustomer.status}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-teal-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> Saved Addresses
                </div>
                {selectedCustomer.addresses.map((addr, i) => (
                  <div key={i} className="text-slate-300 text-[11px] leading-relaxed">
                    <strong>{addr.fullName}</strong> — {addr.addressLine1}, {addr.city},{' '}
                    {addr.state} - {addr.postalCode}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
