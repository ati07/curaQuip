'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Sparkles,
  CalendarCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  DollarSign,
  FileText,
  Search,
  Plus,
  X,
  Trash2,
  Pencil,
  FileDown,
  Settings,
  Link as LinkIcon,
} from 'lucide-react';
import { RentalRecord, RentalStatus, RentalDuration } from '@/types';
import { RentalService } from '@/services';
import { useToast } from '@/context/ToastContext';

function calcEndDate(startDate: string, duration: RentalDuration): string {
  if (!startDate) return '';
  const d = new Date(startDate);
  switch (duration) {
    case 'daily':       d.setDate(d.getDate() + 1); break;
    case 'weekly':      d.setDate(d.getDate() + 7); break;
    case 'threeMonths': d.setMonth(d.getMonth() + 3); break;
    case 'sixMonths':   d.setMonth(d.getMonth() + 6); break;
    case 'yearly':      d.setFullYear(d.getFullYear() + 1); break;
    default:            d.setMonth(d.getMonth() + 1); break; // monthly
  }
  return d.toISOString().split('T')[0];
}

function calcRentalTotal(startDate: string, endDate: string, duration: RentalDuration, rate: number): number {
  const ms = new Date(endDate).getTime() - new Date(startDate).getTime();
  const days = Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)));
  switch (duration) {
    case 'daily':       return rate * days;
    case 'weekly':      return rate * Math.max(1, Math.round(days / 7));
    case 'threeMonths': return rate * Math.max(1, Math.round(days / 90));
    case 'sixMonths':   return rate * Math.max(1, Math.round(days / 180));
    case 'yearly':      return rate * Math.max(1, Math.round(days / 365));
    default:            return rate * Math.max(1, Math.round(days / 30));
  }
}

const RATE_LABEL: Record<RentalDuration, string> = {
  daily: '/day', weekly: '/wk', monthly: '/mo',
  threeMonths: '/3mo', sixMonths: '/6mo', yearly: '/yr',
};

const PAGE_SIZE = 25;

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function currentMonthRange() {
  const now = new Date();
  return {
    from: localDateStr(new Date(now.getFullYear(), now.getMonth(), 1)),
    to:   localDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

export default function AdminRentalsPage() {
  const { showToast } = useToast();
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState(() => currentMonthRange().from);
  const [dateTo, setDateTo]     = useState(() => currentMonthRange().to);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editRental, setEditRental] = useState<RentalRecord | null>(null);
  const [editForm, setEditForm] = useState({
    customerName: '', customerPhone: '', customerEmail: '', patientPhone: '',
    productName: '', deliveryAddress: '',
    startDate: '', endDate: '', duration: 'monthly' as RentalDuration,
    monthlyAmount: '' as number | '', securityDeposit: '' as number | '',
    deliveryCharge: '' as number | '',
    notes: '',
    manualTotal: false,
    totalAmountOverride: '' as number | '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Manage modal (status + notes + payment link)
  const [manageRental, setManageRental] = useState<RentalRecord | null>(null);
  const [manageStatus, setManageStatus] = useState<RentalStatus>('Booked');
  const [manageNotes, setManageNotes] = useState('');
  const [manageAmount, setManageAmount] = useState<number | ''>('');
  const [manageRefundAmount, setManageRefundAmount] = useState<number | ''>('');
  const [savingRefund, setSavingRefund] = useState(false);
  const [savingManage, setSavingManage] = useState(false);
  const [plinkBusy, setPlinkBusy] = useState(false);
  const [manualPayMethod, setManualPayMethod] = useState('Cash');
  const [cashCollectedBy, setCashCollectedBy] = useState('');
  const [markPaidBusy, setMarkPaidBusy] = useState(false);
  const [cancelPayBusy, setCancelPayBusy] = useState(false);

  const openManageRental = (rental: RentalRecord) => {
    setManageRental(rental);
    setManageStatus(rental.status);
    setManageNotes(rental.notes || '');
    setManageAmount('');
    setManageRefundAmount(rental.refundAmount ?? '');
    setManualPayMethod('Cash');
    setCashCollectedBy('');
  };

  const handleSaveManage = async () => {
    if (!manageRental) return;
    setSavingManage(true);
    try {
      const updated = await RentalService.update(manageRental.id, { status: manageStatus, notes: manageNotes || undefined });
      if (updated) {
        setRentals((prev) => prev.map((r) => (r.id === manageRental.id ? updated : r)));
        setManageRental(updated);
      }
      showToast('Rental updated.', 'success');
    } catch {
      showToast('Failed to update rental.', 'error');
    } finally {
      setSavingManage(false);
    }
  };

  const handleRentalPaymentLink = async () => {
    if (!manageRental) return;
    if (!manageAmount || manageAmount <= 0) { showToast('Enter a valid amount.', 'error'); return; }
    setPlinkBusy(true);
    try {
      const { shortUrl } = await RentalService.createPaymentLink(manageRental.id, Number(manageAmount));
      showToast('Payment link created.', 'success');
      setManageRental((prev) => prev ? { ...prev, paymentLinkUrl: shortUrl, rentalPaymentStatus: 'Link Sent' } : null);
      const data = await RentalService.getAll();
      setRentals(data);
    } catch {
      showToast('Could not create payment link.', 'error');
    } finally {
      setPlinkBusy(false);
    }
  };

  const handleMarkRentalPaid = async () => {
    if (!manageRental) return;
    if (!manageAmount || Number(manageAmount) <= 0) { showToast('Enter a valid amount.', 'error'); return; }
    setMarkPaidBusy(true);
    try {
      const updated = await RentalService.markPaid(manageRental.id, manualPayMethod, Number(manageAmount), manualPayMethod === 'Cash' ? cashCollectedBy || undefined : undefined);
      if (updated) {
        setRentals((prev) => prev.map((r) => (r.id === manageRental.id ? updated : r)));
        setManageRental(updated);
      }
      showToast('Payment recorded.', 'success');
    } catch {
      showToast('Failed to record payment.', 'error');
    } finally {
      setMarkPaidBusy(false);
    }
  };

  const handleCancelRentalPayment = async () => {
    if (!manageRental) return;
    setCancelPayBusy(true);
    try {
      const updated = await RentalService.cancelPayment(manageRental.id);
      if (updated) {
        setRentals((prev) => prev.map((r) => (r.id === manageRental.id ? updated : r)));
        setManageRental(updated);
      }
      showToast('Payment cancelled.', 'success');
    } catch {
      showToast('Failed to cancel payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  const handleSaveRefundAmount = async () => {
    if (!manageRental) return;
    setSavingRefund(true);
    try {
      const refund = Number(manageRefundAmount) || 0;
      const updated = await RentalService.update(manageRental.id, { refundAmount: refund });
      if (updated) {
        setRentals((prev) => prev.map((r) => (r.id === manageRental.id ? updated : r)));
        setManageRental(updated);
        setManageRefundAmount(updated.refundAmount ?? '');
      }
      showToast('Refund amount saved.', 'success');
    } catch {
      showToast('Failed to save refund amount.', 'error');
    } finally {
      setSavingRefund(false);
    }
  };

  const handleResetRentalPayment = async () => {
    if (!manageRental) return;
    setCancelPayBusy(true);
    try {
      const updated = await RentalService.resetPayment(manageRental.id);
      if (updated) {
        setRentals((prev) => prev.map((r) => (r.id === manageRental.id ? updated : r)));
        setManageRental(updated);
      }
      showToast('Payment reset to pending.', 'success');
    } catch {
      showToast('Failed to reset payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  // Extension modal
  const [extendingRental, setExtendingRental] = useState<RentalRecord | null>(null);
  const [monthsToAdd, setMonthsToAdd] = useState(1);

  // Create rental modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [createForm, setCreateForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    patientPhone: '',
    deliveryAddress: '',
    productName: '',
    startDate: today,
    endDate: nextMonth,
    duration: 'monthly' as RentalDuration,
    monthlyAmount: '' as number | '',
    securityDeposit: '' as number | '',
    deliveryCharge: '' as number | '',
    status: 'Booked' as RentalStatus,
    notes: '',
    manualTotal: false,
    totalAmountOverride: '' as number | '',
  });

  const resetCreateForm = () =>
    setCreateForm({
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      patientPhone: '',
      deliveryAddress: '',
      productName: '',
      startDate: today,
      endDate: nextMonth,
      duration: 'monthly',
      monthlyAmount: '',
      securityDeposit: '',
      deliveryCharge: '',
      status: 'Booked',
      notes: '',
      manualTotal: false,
      totalAmountOverride: '',
    });

  const handleCreateRental = async () => {
    const { customerName, customerPhone, customerEmail, deliveryAddress, productName, startDate, endDate, monthlyAmount, securityDeposit } = createForm;
    if (!customerName || !customerPhone || !deliveryAddress || !productName || !startDate || !endDate || !monthlyAmount) {
      showToast('Fill in all required fields.', 'error');
      return;
    }
    setCreating(true);
    try {
      const monthly = Number(monthlyAmount);
      const deposit = Number(securityDeposit) || 0;
      const delivery = Number(createForm.deliveryCharge) || 0;
      const baseTotal = createForm.manualTotal && createForm.totalAmountOverride !== ''
        ? Number(createForm.totalAmountOverride)
        : calcRentalTotal(startDate, endDate, createForm.duration, monthly);
      const total = baseTotal + delivery;
      const ts = Date.now();
      await RentalService.create({
        orderId: `manual-${ts}`,
        customerId: `cust-manual-${ts}`,
        customerName,
        customerPhone,
        customerEmail: customerEmail || '',
        patientPhone: createForm.patientPhone || undefined,
        productId: `prod-manual-${ts}`,
        productName,
        productImage: '',
        startDate,
        endDate,
        duration: createForm.duration,
        monthlyAmount: monthly,
        totalAmount: total,
        securityDeposit: deposit,
        depositRefundStatus: 'Held in Escrow',
        status: createForm.status,
        deliveryAddress,
        deliveryCharge: delivery,
        notes: createForm.notes || undefined,
      });
      showToast('Rental created successfully.', 'success');
      setShowCreateModal(false);
      resetCreateForm();
      const data = await RentalService.getAll();
      setRentals(data);
    } catch {
      showToast('Failed to create rental.', 'error');
    } finally {
      setCreating(false);
    }
  };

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

  const openEditRental = (rental: RentalRecord) => {
    setEditRental(rental);
    setEditForm({
      customerName: rental.customerName,
      customerPhone: rental.customerPhone,
      customerEmail: rental.customerEmail || '',
      patientPhone: rental.patientPhone || '',
      productName: rental.productName,
      deliveryAddress: rental.deliveryAddress,
      startDate: rental.startDate,
      endDate: rental.endDate,
      duration: rental.duration,
      monthlyAmount: rental.monthlyAmount,
      securityDeposit: rental.securityDeposit,
      deliveryCharge: rental.deliveryCharge ?? '',
      notes: rental.notes || '',
      manualTotal: false,
      totalAmountOverride: rental.totalAmount,
    });
  };

  const handleSaveEdit = async () => {
    if (!editRental) return;
    setSavingEdit(true);
    try {
      const monthly = Number(editForm.monthlyAmount) || editRental.monthlyAmount;
      const delivery = Number(editForm.deliveryCharge) || 0;
      const baseTotal = editForm.manualTotal && editForm.totalAmountOverride !== ''
        ? Number(editForm.totalAmountOverride)
        : calcRentalTotal(editForm.startDate, editForm.endDate, editForm.duration, monthly);
      const total = baseTotal + delivery;
      const updated = await RentalService.update(editRental.id, {
        customerName: editForm.customerName,
        customerPhone: editForm.customerPhone,
        customerEmail: editForm.customerEmail || '',
        patientPhone: editForm.patientPhone || undefined,
        productName: editForm.productName,
        deliveryAddress: editForm.deliveryAddress,
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        duration: editForm.duration,
        monthlyAmount: monthly,
        totalAmount: total,
        securityDeposit: editForm.securityDeposit !== '' ? Number(editForm.securityDeposit) : editRental.securityDeposit,
        deliveryCharge: delivery,
        notes: editForm.notes || undefined,
      });
      if (updated) setRentals((prev) => prev.map((r) => (r.id === editRental.id ? updated : r)));
      showToast('Rental updated.', 'success');
      setEditRental(null);
    } catch {
      showToast('Failed to update rental.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await RentalService.delete(id);
      setRentals((prev) => prev.filter((r) => r.id !== id));
      showToast('Rental deleted.', 'success');
    } catch {
      showToast('Failed to delete rental.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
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

  const exportCSV = () => {
    const headers = [
      'Rental ID', 'Order ID', 'Customer Name', 'Phone', 'Patient Phone', 'Email',
      'Product', 'Delivery Address', 'Start Date', 'End Date', 'Duration',
      'Monthly Amount (INR)', 'Delivery Charge (INR)', 'Final Total Cost (INR)', 'Security Deposit (INR)', 'Deposit Status',
      'Status', 'Notes',
    ];
    const rows = filtered.map((r) => [
      r.rentalId, r.orderId, r.customerName, r.customerPhone, r.patientPhone ?? '',
      r.customerEmail ?? '', r.productName, r.deliveryAddress, r.startDate, r.endDate,
      r.duration, r.monthlyAmount, r.deliveryCharge ?? 0, r.totalAmount, r.securityDeposit, r.depositRefundStatus,
      r.status, r.notes ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rentals-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = rentals.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (dateFrom && r.createdAt && r.createdAt < dateFrom) return false;
    if (dateTo   && r.createdAt && r.createdAt > dateTo + 'T23:59:59') return false;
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const pageRows   = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
        <div className="flex gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={exportCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
            title="Export visible rows to Excel / CSV"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Rental
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="search"
              placeholder="Search by Agreement #, Patient name, Equipment..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
            />
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
          >
            <option value="all">All Rental Statuses</option>
            <option value="Active">Active</option>
            <option value="Expiring Soon">Expiring Soon</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed / Returned</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500 font-semibold">Date:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="py-1.5 px-3 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-hidden focus:border-teal-500"
          />
          <span className="text-slate-600 text-xs">–</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="py-1.5 px-3 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-hidden focus:border-teal-500"
          />
          <button
            type="button"
            onClick={() => { const r = currentMonthRange(); setDateFrom(r.from); setDateTo(r.to); setPage(1); }}
            className="py-1.5 px-3 text-[11px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold transition-colors"
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => { setDateFrom(''); setDateTo(''); setPage(1); }}
            className="py-1.5 px-3 text-[11px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold transition-colors"
          >
            All Time
          </button>
          <span className="text-[11px] text-slate-500 ml-auto">{filtered.length} rental{filtered.length !== 1 ? 's' : ''}</span>
        </div>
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
              <th className="p-4">Expiry</th>
              <th className="p-4">Financials</th>
              <th className="p-4">Lifecycle Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {pageRows.map((rental) => (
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
                  {(() => {
                    const TERMINAL = new Set(['Completed', 'Returned', 'Cancelled']);
                    if (TERMINAL.has(rental.status)) return <span className="text-slate-600 text-[11px]">—</span>;
                    const daysLeft = Math.ceil((new Date(rental.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    if (daysLeft <= 0) return (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                        Expired
                      </span>
                    );
                    if (daysLeft <= 7) return (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        {daysLeft === 1 ? '1 day left' : `${daysLeft} days left`}
                      </span>
                    );
                    return (
                      <span className="text-[11px] text-slate-400">{daysLeft} days</span>
                    );
                  })()}
                </td>
                <td className="p-4">
                  <div className="font-bold text-white">
                    ₹{rental.monthlyAmount.toLocaleString('en-IN')}{RATE_LABEL[rental.duration] ?? '/mo'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Deposit: ₹{rental.securityDeposit.toLocaleString('en-IN')} ({rental.depositRefundStatus})
                  </div>
                  {(rental.deliveryCharge ?? 0) > 0 && (
                    <div className="text-[10px] text-slate-400">
                      Delivery: ₹{(rental.deliveryCharge ?? 0).toLocaleString('en-IN')}
                    </div>
                  )}
                  <div className={`text-[11px] font-bold mt-1 ${
                    rental.status === 'Completed' || rental.status === 'Returned'
                      ? 'text-teal-400'
                      : 'text-slate-300'
                  }`}>
                    Total: ₹{rental.totalAmount.toLocaleString('en-IN')}
                  </div>
                  {(() => {
                    const ps = rental.rentalPaymentStatus ?? 'Pending';
                    const isPaid = ps === 'Paid';
                    const isCancelled = ps === 'Cancelled';
                    const isLinkSent = ps === 'Link Sent';
                    return (
                      <div>
                        <span className={`mt-1 inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          isPaid ? 'bg-emerald-500/10 text-emerald-400'
                          : isCancelled ? 'bg-slate-700 text-slate-400'
                          : isLinkSent ? 'bg-blue-500/10 text-blue-400'
                          : 'bg-amber-500/10 text-amber-400'
                        }`}>
                          {isPaid ? `Paid${rental.paymentMethod ? ` · ${rental.paymentMethod}` : ''}`
                          : isCancelled ? 'Cancelled'
                          : isLinkSent ? 'Link Sent'
                          : 'Pending'}
                        </span>
                        {isPaid && rental.cashCollectedBy && (
                          <div className="text-[10px] text-slate-400 mt-0.5">By: {rental.cashCollectedBy}</div>
                        )}
                      </div>
                    );
                  })()}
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
                      onClick={() => openManageRental(rental)}
                      className="p-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/20 transition-colors"
                      title="Manage rental (status, notes, payment link)"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditRental(rental)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                      title="Edit rental"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExtendingRental(rental)}
                      className="px-2.5 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/20 text-[11px] font-bold transition-colors"
                      title="Extend rental term"
                    >
                      Extend
                    </button>
                    <Link
                      href={`/admin/rentals/${rental.id}/receipt`}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors border border-slate-700"
                      title="View receipt"
                      target="_blank"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </Link>
                    {confirmDeleteId === rental.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => handleDelete(rental.id)}
                          className="py-1 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-[11px] border border-rose-500/30 transition-colors disabled:opacity-40"
                        >
                          {deleting ? '…' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="py-1 px-2 rounded-lg bg-slate-800 text-slate-400 font-bold text-[11px] border border-slate-700 transition-colors"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rental.id)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 transition-colors"
                        title="Delete rental"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-slate-500">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="py-1.5 px-3 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-40 transition-colors"
            >
              ← Prev
            </button>
            <span className="px-3 text-xs text-slate-400">{safePage} / {totalPages}</span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="py-1.5 px-3 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-40 transition-colors"
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* Manage Rental Modal */}
      {manageRental && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-teal-400" /> Manage Rental
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{manageRental.rentalId} · {manageRental.customerName}</p>
              </div>
              <button type="button" onClick={() => setManageRental(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Rental Status</label>
                <select
                  value={manageStatus}
                  onChange={(e) => setManageStatus(e.target.value as RentalStatus)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Booked">Booked</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Active">Active</option>
                  <option value="Due Soon">Due Soon</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Return Requested">Return Requested</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Returned">Returned</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Notes / Remarks</label>
                <textarea
                  rows={3}
                  value={manageNotes}
                  onChange={(e) => setManageNotes(e.target.value)}
                  placeholder="Any special instructions or remarks (optional)"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingManage}
                  onClick={handleSaveManage}
                  className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
                >
                  {savingManage ? 'Saving…' : 'Save Changes'}
                </button>
              </div>

              <div className="border-t border-slate-800 pt-4">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Payment</p>
                {manageRental.rentalPaymentStatus === 'Paid' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <span className="text-emerald-400 font-bold text-xs">
                          Paid{manageRental.paymentAmount ? ` ₹${manageRental.paymentAmount.toLocaleString('en-IN')}` : ''}
                        </span>
                        {manageRental.paymentMethod && (
                          <span className="text-emerald-300/70 text-[10px] ml-1.5">via {manageRental.paymentMethod}</span>
                        )}
                        {(manageRental.refundAmount ?? 0) > 0 && (
                          <div className="text-rose-400 text-[10px] mt-0.5">
                            Refunded: ₹{manageRental.refundAmount!.toLocaleString('en-IN')} · Net: ₹{((manageRental.paymentAmount ?? 0) - manageRental.refundAmount!).toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-300 text-xs mb-1">Refund Amount (₹)</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={manageRefundAmount}
                          onChange={(e) => setManageRefundAmount(e.target.value !== '' ? Number(e.target.value) : '')}
                          placeholder="0"
                          min={0}
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingRefund}
                          onClick={handleSaveRefundAmount}
                          className="py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs disabled:opacity-40"
                        >
                          {savingRefund ? 'Saving…' : 'Save'}
                        </button>
                      </div>
                      {manageRefundAmount !== '' && Number(manageRefundAmount) > 0 && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Net kept: ₹{((manageRental.paymentAmount ?? 0) - Number(manageRefundAmount)).toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  </div>
                ) : manageRental.rentalPaymentStatus === 'Cancelled' ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800 border border-slate-700">
                      <X className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-400 font-bold text-xs">Payment cancelled</span>
                    </div>
                    <button
                      type="button"
                      disabled={cancelPayBusy}
                      onClick={handleResetRentalPayment}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 text-xs font-bold disabled:opacity-40"
                    >
                      Reset to Pending
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">Amount (₹) <span className="text-rose-400">*</span></label>
                      <input
                        type="number"
                        value={manageAmount}
                        onChange={(e) => setManageAmount(e.target.value !== '' ? Number(e.target.value) : '')}
                        placeholder="e.g. 3000 (monthly rent) or 6000 (deposit)"
                        min={1}
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      />
                      <p className="text-[10px] text-slate-500 mt-1">
                        Monthly: ₹{manageRental.monthlyAmount.toLocaleString('en-IN')} · Deposit: ₹{manageRental.securityDeposit.toLocaleString('en-IN')}
                      </p>
                    </div>
                    {manageRental.paymentLinkUrl && (
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={manageRental.paymentLinkUrl}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-teal-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard.writeText(manageRental.paymentLinkUrl!); showToast('Link copied.', 'success'); }}
                          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700"
                        >
                          Copy
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={plinkBusy}
                      onClick={handleRentalPaymentLink}
                      className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 font-bold text-xs disabled:opacity-40"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      {plinkBusy ? 'Generating…' : manageRental.paymentLinkUrl ? 'Regenerate Payment Link' : 'Generate Payment Link'}
                    </button>
                    <div className="flex items-center gap-2 my-0.5">
                      <div className="flex-1 h-px bg-slate-800" />
                      <span className="text-[10px] text-slate-500">or collect manually</span>
                      <div className="flex-1 h-px bg-slate-800" />
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={manualPayMethod}
                        onChange={(e) => setManualPayMethod(e.target.value)}
                        className="py-2 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      >
                        <option>Cash</option>
                        <option>UPI</option>
                        <option>Bank Transfer</option>
                        <option>Cheque</option>
                      </select>
                      <button
                        type="button"
                        disabled={markPaidBusy}
                        onClick={handleMarkRentalPaid}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs disabled:opacity-40"
                      >
                        {markPaidBusy ? 'Saving…' : 'Mark as Paid'}
                      </button>
                    </div>
                    {manualPayMethod === 'Cash' && (
                      <input
                        type="text"
                        value={cashCollectedBy}
                        onChange={(e) => setCashCollectedBy(e.target.value)}
                        placeholder="Cash collected by (name)"
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      />
                    )}
                    <button
                      type="button"
                      disabled={cancelPayBusy}
                      onClick={handleCancelRentalPayment}
                      className="text-[10px] text-rose-400 hover:text-rose-300 disabled:opacity-40"
                    >
                      Cancel Payment
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Rental Modal */}
      {editRental && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-teal-400" /> Edit Rental — {editRental.rentalId}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{editRental.productName}</p>
              </div>
              <button type="button" onClick={() => setEditRental(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Customer</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Name</label>
                  <input type="text" value={editForm.customerName} onChange={(e) => setEditForm((f) => ({ ...f, customerName: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone</label>
                  <input type="tel" value={editForm.customerPhone} onChange={(e) => setEditForm((f) => ({ ...f, customerPhone: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Email</label>
                  <input type="email" value={editForm.customerEmail} onChange={(e) => setEditForm((f) => ({ ...f, customerEmail: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Patient Phone</label>
                  <input type="tel" value={editForm.patientPhone} onChange={(e) => setEditForm((f) => ({ ...f, patientPhone: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Delivery Address</label>
                  <input type="text" value={editForm.deliveryAddress} onChange={(e) => setEditForm((f) => ({ ...f, deliveryAddress: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipment & Period</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Product Name</label>
                  <input type="text" value={editForm.productName} onChange={(e) => setEditForm((f) => ({ ...f, productName: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Start Date</label>
                    <input type="date" value={editForm.startDate} onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value, endDate: calcEndDate(e.target.value, f.duration) }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">End Date</label>
                    <input type="date" value={editForm.endDate} onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duration Type</label>
                  <select value={editForm.duration} onChange={(e) => setEditForm((f) => { const dur = e.target.value as RentalDuration; return { ...f, duration: dur, endDate: calcEndDate(f.startDate, dur) }; })}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="monthly">Monthly</option>
                    <option value="threeMonths">3 Months</option>
                    <option value="sixMonths">6 Months</option>
                    <option value="yearly">Yearly</option>
                    <option value="weekly">Weekly</option>
                    <option value="daily">Daily</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Rate (₹{RATE_LABEL[editForm.duration]})
                    </label>
                    <input type="number" value={editForm.monthlyAmount} onChange={(e) => setEditForm((f) => ({ ...f, monthlyAmount: e.target.value !== '' ? Number(e.target.value) : '' }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Security Deposit (₹)</label>
                    <input type="number" value={editForm.securityDeposit} onChange={(e) => setEditForm((f) => ({ ...f, securityDeposit: e.target.value !== '' ? Number(e.target.value) : '' }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Delivery Charge (₹)</label>
                  <input type="number" value={editForm.deliveryCharge} onChange={(e) => setEditForm((f) => ({ ...f, deliveryCharge: e.target.value !== '' ? Number(e.target.value) : '' }))}
                    placeholder="0"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editForm.manualTotal}
                      onChange={(e) => setEditForm((f) => ({ ...f, manualTotal: e.target.checked }))}
                      className="w-3.5 h-3.5 accent-teal-500"
                    />
                    <span className="font-bold text-slate-300">Set total amount manually</span>
                  </label>
                  {editForm.manualTotal && (
                    <input
                      type="number"
                      value={editForm.totalAmountOverride}
                      onChange={(e) => setEditForm((f) => ({ ...f, totalAmountOverride: e.target.value !== '' ? Number(e.target.value) : '' }))}
                      placeholder="Enter exact total (₹)"
                      className="mt-1.5 w-full py-2 px-3 rounded-xl bg-slate-950 border border-teal-500 text-white text-xs focus:border-teal-400 focus:outline-none"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Notes</label>
              <textarea rows={2} value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="optional"
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setEditRental(null)} className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={savingEdit} onClick={handleSaveEdit}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Rental Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-teal-400" /> Create Rental
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Walk-in, phone call, or offline booking</p>
              </div>
              <button type="button" onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Customer */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Customer</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Name <span className="text-rose-400">*</span></label>
                  <input type="text" value={createForm.customerName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerName: e.target.value }))}
                    placeholder="Patient / customer name"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone <span className="text-rose-400">*</span></label>
                  <input type="tel" value={createForm.customerPhone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerPhone: e.target.value }))}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Email</label>
                  <input type="email" value={createForm.customerEmail}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerEmail: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Patient Phone</label>
                  <input type="tel" value={createForm.patientPhone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, patientPhone: e.target.value }))}
                    placeholder="If different from above"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Delivery Address <span className="text-rose-400">*</span></label>
                  <input type="text" value={createForm.deliveryAddress}
                    onChange={(e) => setCreateForm((f) => ({ ...f, deliveryAddress: e.target.value }))}
                    placeholder="Full address with city"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
              </div>

              {/* Equipment & Period */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipment & Period</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Equipment / Product Name <span className="text-rose-400">*</span></label>
                  <input type="text" value={createForm.productName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, productName: e.target.value }))}
                    placeholder="e.g. Philips Respironics EverFlo 5L"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Start Date <span className="text-rose-400">*</span></label>
                    <input type="date" value={createForm.startDate}
                      onChange={(e) => setCreateForm((f) => ({ ...f, startDate: e.target.value, endDate: calcEndDate(e.target.value, f.duration) }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">End Date <span className="text-rose-400">*</span></label>
                    <input type="date" value={createForm.endDate}
                      onChange={(e) => setCreateForm((f) => ({ ...f, endDate: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duration Type</label>
                  <select value={createForm.duration}
                    onChange={(e) => setCreateForm((f) => { const dur = e.target.value as RentalDuration; return { ...f, duration: dur, endDate: calcEndDate(f.startDate, dur) }; })}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="monthly">Monthly</option>
                    <option value="threeMonths">3 Months</option>
                    <option value="sixMonths">6 Months</option>
                    <option value="yearly">Yearly</option>
                    <option value="weekly">Weekly</option>
                    <option value="daily">Daily</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Rate (₹{RATE_LABEL[createForm.duration]}) <span className="text-rose-400">*</span>
                    </label>
                    <input type="number" value={createForm.monthlyAmount}
                      onChange={(e) => setCreateForm((f) => ({ ...f, monthlyAmount: e.target.value ? Number(e.target.value) : '' }))}
                      placeholder="e.g. 3000"
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Security Deposit (₹)</label>
                    <input type="number" value={createForm.securityDeposit}
                      onChange={(e) => setCreateForm((f) => ({ ...f, securityDeposit: e.target.value ? Number(e.target.value) : '' }))}
                      placeholder="optional"
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Delivery Charge (₹)</label>
                  <input type="number" value={createForm.deliveryCharge}
                    onChange={(e) => setCreateForm((f) => ({ ...f, deliveryCharge: e.target.value ? Number(e.target.value) : '' }))}
                    placeholder="0"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={createForm.manualTotal}
                      onChange={(e) => setCreateForm((f) => ({ ...f, manualTotal: e.target.checked }))}
                      className="w-3.5 h-3.5 accent-teal-500"
                    />
                    <span className="font-bold text-slate-300">Set total amount manually</span>
                  </label>
                  {createForm.manualTotal && (
                    <input
                      type="number"
                      value={createForm.totalAmountOverride}
                      onChange={(e) => setCreateForm((f) => ({ ...f, totalAmountOverride: e.target.value ? Number(e.target.value) : '' }))}
                      placeholder="Enter exact total (₹)"
                      className="mt-1.5 w-full py-2 px-3 rounded-xl bg-slate-950 border border-teal-500 text-white text-xs focus:border-teal-400 focus:outline-none"
                    />
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Initial Status</label>
                  <select value={createForm.status}
                    onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value as RentalStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="Booked">Booked</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Active">Active</option>
                    <option value="Upcoming">Upcoming</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Notes</label>
              <textarea rows={2} value={createForm.notes}
                onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Any special instructions or remarks (optional)"
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
            </div>

            {createForm.monthlyAmount && createForm.startDate && createForm.endDate && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                {(Number(createForm.deliveryCharge) || 0) > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Delivery Charge:</span>
                    <span>₹{(Number(createForm.deliveryCharge) || 0).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-white">
                  <span className="text-slate-400">{createForm.manualTotal ? 'Total (manual):' : 'Estimated Total:'}</span>
                  <span className="text-teal-400">
                    ₹{(
                      (createForm.manualTotal && createForm.totalAmountOverride !== ''
                        ? Number(createForm.totalAmountOverride)
                        : calcRentalTotal(createForm.startDate, createForm.endDate, createForm.duration, Number(createForm.monthlyAmount))
                      ) + (Number(createForm.deliveryCharge) || 0)
                    ).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">
                Cancel
              </button>
              <button type="button" disabled={creating} onClick={handleCreateRental}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {creating ? 'Creating…' : 'Create Rental'}
              </button>
            </div>
          </div>
        </div>
      )}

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
