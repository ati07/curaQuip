'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Sparkles,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  DollarSign,
  Printer,
  Search,
} from 'lucide-react';
import { RentalRecord, RentalStatus } from '@/types';
import { RentalService } from '@/services';
import { useToast } from '@/context/ToastContext';

export default function AdminRentalsPage() {
  const { showToast } = useToast();
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Extension modal
  const [extendingRental, setExtendingRental] = useState<RentalRecord | null>(null);
  const [monthsToAdd, setMonthsToAdd] = useState(1);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await RentalService.getAll();
      setRentals(data);
      setLoading(false);
    }
    load();
  }, []);

  const handleUpdateStatus = async (rentalId: string, status: RentalStatus) => {
    const updated = await RentalService.updateStatus(rentalId, status);
    if (updated) {
      setRentals((prev) => prev.map((r) => (r.id === rentalId ? updated : r)));
      showToast(`Rental status updated to ${status}`, 'success');
    }
  };

  const handleConfirmExtension = async () => {
    if (!extendingRental) return;
    const updated = await RentalService.extendRental(extendingRental.id, monthsToAdd);
    if (updated) {
      setRentals((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast(`Rental extended by ${monthsToAdd} month(s) successfully!`, 'success');
      setExtendingRental(null);
    }
  };

  const filtered = rentals.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        r.rentalId.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        (r.customerPhone || r.patientPhone || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-teal-400" />
            Rental Operations &amp; Lifecycle Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track active medical device leases, tenure renewals, security deposit balances, and return pickups.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <input
            type="search"
            placeholder="Search by Agreement #, Patient name, Equipment..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
        >
          <option value="all">All Rental Statuses</option>
          <option value="Active">Active</option>
          <option value="Expiring Soon">Expiring Soon</option>
          <option value="Overdue">Overdue</option>
          <option value="Completed">Completed / Returned</option>
        </select>
      </div>

      {/* Rentals Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
              <th className="p-4">Rental Agreement</th>
              <th className="p-4">Patient &amp; Contact</th>
              <th className="p-4">Equipment Model</th>
              <th className="p-4">Tenure Period</th>
              <th className="p-4">Financials</th>
              <th className="p-4">Lifecycle Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {filtered.map((rental) => (
              <tr key={rental.id} className="hover:bg-slate-900/50">
                <td className="p-4">
                  <div className="font-mono font-bold text-white">{rental.rentalId}</div>
                  <div className="text-[10px] text-slate-500">Order #{rental.orderId}</div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-slate-200">{rental.customerName}</div>
                  <div className="text-[10px] text-slate-400">{rental.customerPhone || rental.patientPhone}</div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-white max-w-[180px] truncate">{rental.productName}</div>
                </td>
                <td className="p-4 text-slate-300">
                  <div>From: {rental.startDate}</div>
                  <div className="font-bold text-teal-400">To: {rental.endDate}</div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-white">
                    ₹{rental.monthlyAmount.toLocaleString('en-IN')}/mo
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Deposit: ₹{rental.securityDeposit.toLocaleString('en-IN')} ({rental.depositRefundStatus})
                  </div>
                </td>
                <td className="p-4">
                  <select
                    value={rental.status}
                    onChange={(e) => handleUpdateStatus(rental.id, e.target.value as RentalStatus)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border outline-hidden ${
                      rental.status === 'Active'
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                        : rental.status === 'Expiring Soon'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                        : rental.status === 'Overdue'
                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <option value="Booked">Booked</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Active">Active</option>
                    <option value="Expiring Soon">Expiring Soon</option>
                    <option value="Return Requested">Return Requested</option>
                    <option value="Completed">Completed / Returned</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setExtendingRental(rental)}
                      className="px-2.5 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/20 text-[11px] font-bold transition-colors"
                      title="Extend rental term"
                    >
                      Extend
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 transition-colors"
                      title="Print Rental Agreement"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Rental Extension Modal */}
      {extendingRental && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full text-white space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">
              Extend Rental Period
            </h3>
            <p className="text-xs text-slate-400">
              Customer: <strong>{extendingRental.customerName}</strong>
              <br />
              Equipment: <strong>{extendingRental.productName}</strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Select Additional Months:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonthsToAdd(m)}
                    className={`p-3 rounded-xl text-xs font-bold border text-center transition-all ${
                      monthsToAdd === m
                        ? 'bg-teal-500/20 border-teal-500 text-teal-300 ring-2 ring-teal-500/20'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div>+{m} Month{m > 1 ? 's' : ''}</div>
                    <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                      ₹{(extendingRental.monthlyAmount * m).toLocaleString('en-IN')}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl text-xs flex justify-between font-bold text-white">
              <span>Extension Invoice:</span>
              <span className="text-teal-400">
                ₹{(extendingRental.monthlyAmount * monthsToAdd).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtendingRental(null)}
                className="py-2.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExtension}
                className="py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs"
              >
                Confirm Extension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
