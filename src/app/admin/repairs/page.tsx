'use client';

import React, { useState, useEffect } from 'react';
import { RepairRequest, RepairStatus, RepairPriority } from '@/types';
import { RepairService } from '@/services';
import { useToast } from '@/context/ToastContext';
import Link from 'next/link';
import {
  Wrench,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  User,
  Phone,
  MapPin,
  FileText,
  DollarSign,
  ChevronDown,
  X,
  Sparkles,
  Plus,
  Trash2,
  FileDown,
} from 'lucide-react';

const STATUS_LIST: RepairStatus[] = [
  'Requested',
  'Technician Assigned',
  'In Diagnostic',
  'Awaiting Approval',
  'In Repair',
  'Calibrated & Tested',
  'Completed',
  'Cancelled',
];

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

export default function AdminRepairsPage() {
  const { showToast } = useToast();

  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState(() => currentMonthRange().from);
  const [dateTo, setDateTo]     = useState(() => currentMonthRange().to);
  const [page, setPage] = useState(1);

  // Selected Request for Editing Modal
  const [selectedTicket, setSelectedTicket] = useState<RepairRequest | null>(null);
  const [modalStatus, setModalStatus] = useState<RepairStatus>('Requested');
  const [modalTech, setModalTech] = useState('');
  const [modalTechPhone, setModalTechPhone] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [modalEstCost, setModalEstCost] = useState<number | ''>('');
  const [modalFinalCost, setModalFinalCost] = useState<number | ''>('');
  const [modalDeliveryCharge, setModalDeliveryCharge] = useState<number | ''>('');
  const [saving, setSaving] = useState(false);
  const [plinkBusy, setPlinkBusy] = useState(false);
  const [manualPayMethod, setManualPayMethod] = useState('Cash');
  const [manualPayAmount, setManualPayAmount] = useState<number | ''>('');
  const [cashCollectedBy, setCashCollectedBy] = useState('');
  const [markPaidBusy, setMarkPaidBusy] = useState(false);
  const [cancelPayBusy, setCancelPayBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Create ticket modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    address: '',
    city: '',
    equipmentType: '',
    brand: '',
    modelOrSerial: '',
    issueDescription: '',
    priority: 'Standard (24-48 hrs)' as RepairPriority,
    serviceType: 'Doorstep Inspection' as RepairRequest['serviceType'],
    assignedTechnician: '',
    estimatedCost: '' as number | '',
    deliveryCharge: '' as number | '',
    contactDate: new Date().toISOString().split('T')[0],
  });

  const resetCreateForm = () =>
    setCreateForm({
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      address: '',
      city: '',
      equipmentType: '',
      brand: '',
      modelOrSerial: '',
      issueDescription: '',
      priority: 'Standard (24-48 hrs)',
      serviceType: 'Doorstep Inspection',
      assignedTechnician: '',
      estimatedCost: '',
      deliveryCharge: '',
      contactDate: new Date().toISOString().split('T')[0],
    });

  // Edit basic info modal
  const [editTicket, setEditTicket] = useState<RepairRequest | null>(null);
  const [editForm, setEditForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    address: '',
    city: '',
    equipmentType: '',
    brand: '',
    modelOrSerial: '',
    issueDescription: '',
    priority: 'Standard (24-48 hrs)' as RepairPriority,
    serviceType: 'Doorstep Inspection' as RepairRequest['serviceType'],
    contactDate: '',
    estimatedCost: '' as number | '',
    finalCost: '' as number | '',
    deliveryCharge: '' as number | '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const handleCreateTicket = async () => {
    const { customerName, customerPhone, city, equipmentType, brand, issueDescription } = createForm;
    if (!customerName || !customerPhone || !city || !equipmentType || !brand || !issueDescription) {
      showToast('Fill in all required fields.', 'error');
      return;
    }
    setCreating(true);
    try {
      await RepairService.create({
        customerName,
        customerPhone,
        customerEmail: createForm.customerEmail,
        address: createForm.address,
        city,
        equipmentType,
        brand,
        modelOrSerial: createForm.modelOrSerial || undefined,
        issueDescription,
        priority: createForm.priority,
        serviceType: createForm.serviceType,
        assignedTechnician: createForm.assignedTechnician || undefined,
        estimatedCost: createForm.estimatedCost ? Number(createForm.estimatedCost) : undefined,
        deliveryCharge: Number(createForm.deliveryCharge) || 0,
        contactDate: createForm.contactDate || undefined,
      });
      showToast('Ticket created successfully.', 'success');
      setShowCreateModal(false);
      resetCreateForm();
      await loadRepairs();
    } catch {
      showToast('Failed to create ticket.', 'error');
    } finally {
      setCreating(false);
    }
  };

  // Real biomedical engineers to offer in the "Assign" picker — console users
  // with an ADMIN/STAFF role. Admins can list them via /api/users; for STAFF
  // (who can't read that endpoint) the list stays empty and the field falls
  // back to free text, so assignment still works.
  const [technicians, setTechnicians] = useState<string[]>([]);

  const loadRepairs = async () => {
    setLoading(true);
    const data = await RepairService.getAll();
    setRepairs(data);
    setLoading(false);
  };

  useEffect(() => {
    let isMounted = true;
    RepairService.getAll().then((data) => {
      if (isMounted) {
        setRepairs(data);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/users')
      .then((res) => (res.ok ? res.json() : []))
      .then((users: Array<{ name: string; department: string | null; isActive: boolean }>) => {
        if (!isMounted || !Array.isArray(users)) return;
        const names = users
          .filter((u) => u.isActive && u.name)
          .map((u) => (u.department ? `${u.name} (${u.department})` : u.name));
        setTechnicians(names);
      })
      .catch(() => {
        /* STAFF role can't list users; the field falls back to free text. */
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const openManageModal = (ticket: RepairRequest) => {
    setSelectedTicket(ticket);
    setModalStatus(ticket.status);
    setModalTech(ticket.assignedTechnician || '');
    setModalTechPhone(ticket.assignedTechnicianPhone || '');
    setModalNotes(ticket.diagnosticNotes || '');
    setModalEstCost(ticket.estimatedCost || '');
    setModalFinalCost(ticket.finalCost || '');
    setModalDeliveryCharge(ticket.deliveryCharge ?? '');
    setManualPayMethod('Cash');
    setCashCollectedBy('');
    const base = ticket.finalCost ?? ticket.estimatedCost ?? 0;
    setManualPayAmount(base + (ticket.deliveryCharge ?? 0) || '');
  };

  const openEditInfo = (ticket: RepairRequest) => {
    setEditTicket(ticket);
    setEditForm({
      customerName: ticket.customerName,
      customerPhone: ticket.customerPhone,
      customerEmail: ticket.customerEmail || '',
      address: ticket.address || '',
      city: ticket.city,
      equipmentType: ticket.equipmentType,
      brand: ticket.brand,
      modelOrSerial: ticket.modelOrSerial || '',
      issueDescription: ticket.issueDescription,
      priority: ticket.priority,
      serviceType: ticket.serviceType,
      contactDate: ticket.contactDate || new Date().toISOString().split('T')[0],
      estimatedCost: ticket.estimatedCost ?? '',
      finalCost: ticket.finalCost ?? '',
      deliveryCharge: ticket.deliveryCharge ?? '',
    });
  };

  const handleSaveEditInfo = async () => {
    if (!editTicket) return;
    setSavingEdit(true);
    try {
      await RepairService.update(editTicket.id, {
        customerName: editForm.customerName,
        customerPhone: editForm.customerPhone,
        customerEmail: editForm.customerEmail || undefined,
        address: editForm.address || undefined,
        city: editForm.city,
        equipmentType: editForm.equipmentType,
        brand: editForm.brand,
        modelOrSerial: editForm.modelOrSerial || undefined,
        issueDescription: editForm.issueDescription,
        priority: editForm.priority,
        serviceType: editForm.serviceType,
        contactDate: editForm.contactDate || undefined,
        estimatedCost: editForm.estimatedCost !== '' ? Number(editForm.estimatedCost) : undefined,
        finalCost: editForm.finalCost !== '' ? Number(editForm.finalCost) : undefined,
        deliveryCharge: Number(editForm.deliveryCharge) || 0,
      });
      showToast(`Updated ticket ${editTicket.ticketNumber}`, 'success');
      setEditTicket(null);
      await loadRepairs();
    } catch {
      showToast('Failed to update ticket.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await RepairService.delete(id);
      setRepairs((prev) => prev.filter((r) => r.id !== id));
      showToast('Ticket deleted.', 'success');
    } catch {
      showToast('Failed to delete ticket.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setSaving(true);
    try {
      await RepairService.update(selectedTicket.id, {
        status: modalStatus,
        assignedTechnician: modalTech || undefined,
        assignedTechnicianPhone: modalTechPhone || undefined,
        diagnosticNotes: modalNotes || undefined,
        estimatedCost: modalEstCost !== '' ? Number(modalEstCost) : undefined,
        finalCost: modalFinalCost !== '' ? Number(modalFinalCost) : undefined,
        deliveryCharge: Number(modalDeliveryCharge) || 0,
      });

      showToast(`Updated ticket ${selectedTicket.ticketNumber}`, 'success');
      setSelectedTicket(null);
      await loadRepairs();
    } catch {
      showToast('Failed to update ticket.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Persist the current quote first (the payment-link API reads the amount from
  // the saved record), then generate the Razorpay link. Razorpay also sends it
  // to the customer over SMS + email; the returned short URL is shown to staff.
  const handleGeneratePaymentLink = async () => {
    if (!selectedTicket) return;
    const amount = modalFinalCost || modalEstCost;
    if (!amount) {
      showToast('Set an estimated or final cost first.', 'error');
      return;
    }
    setPlinkBusy(true);
    try {
      const updated = await RepairService.update(selectedTicket.id, {
        status: modalStatus,
        assignedTechnician: modalTech || undefined,
        diagnosticNotes: modalNotes || undefined,
        estimatedCost: modalEstCost !== '' ? Number(modalEstCost) : undefined,
        finalCost: modalFinalCost !== '' ? Number(modalFinalCost) : undefined,
        deliveryCharge: Number(modalDeliveryCharge) || 0,
      });
      const { shortUrl } = await RepairService.createPaymentLink(selectedTicket.id);
      showToast('Payment link created and sent to the customer.', 'success');
      // Reflect the new link in the open modal and the table.
      setSelectedTicket(
        updated ? { ...updated, repairPaymentStatus: 'Link Sent', paymentLinkUrl: shortUrl } : null
      );
      await loadRepairs();
    } catch {
      showToast('Could not create the payment link.', 'error');
    } finally {
      setPlinkBusy(false);
    }
  };

  const copyPaymentLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Payment link copied.', 'success');
    } catch {
      showToast('Could not copy — select and copy the link manually.', 'error');
    }
  };

  const handleMarkRepairPaid = async () => {
    if (!selectedTicket) return;
    const amount = Number(manualPayAmount || modalFinalCost || modalEstCost || 0);
    if (amount <= 0) { showToast('Enter a valid amount.', 'error'); return; }
    setMarkPaidBusy(true);
    try {
      const updated = await RepairService.markPaid(selectedTicket.id, manualPayMethod, amount, manualPayMethod === 'Cash' ? cashCollectedBy || undefined : undefined);
      if (updated) {
        setSelectedTicket(updated);
        await loadRepairs();
      }
      showToast('Payment recorded.', 'success');
    } catch {
      showToast('Failed to record payment.', 'error');
    } finally {
      setMarkPaidBusy(false);
    }
  };

  const handleCancelRepairPayment = async () => {
    if (!selectedTicket) return;
    setCancelPayBusy(true);
    try {
      const updated = await RepairService.cancelPayment(selectedTicket.id);
      if (updated) {
        setSelectedTicket(updated);
        await loadRepairs();
      }
      showToast('Payment cancelled.', 'success');
    } catch {
      showToast('Failed to cancel payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  const handleResetRepairPayment = async () => {
    if (!selectedTicket) return;
    setCancelPayBusy(true);
    try {
      const updated = await RepairService.resetPayment(selectedTicket.id);
      if (updated) {
        setSelectedTicket(updated);
        await loadRepairs();
      }
      showToast('Payment reset to pending.', 'success');
    } catch {
      showToast('Failed to reset payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      'Ticket #', 'Customer Name', 'Phone', 'Email', 'City', 'Address',
      'Equipment Type', 'Brand', 'Model / Serial', 'Issue Description',
      'Priority', 'Service Type', 'Assigned Technician', 'Contact Date',
      'Status', 'Estimated Cost (INR)', 'Final Cost (INR)', 'Delivery Charge (INR)', 'Total (INR)', 'Payment Status',
    ];
    const rows = filteredRepairs.map((r) => [
      r.ticketNumber, r.customerName, r.customerPhone, r.customerEmail ?? '',
      r.city, r.address ?? '', r.equipmentType, r.brand, r.modelOrSerial ?? '',
      r.issueDescription, r.priority, r.serviceType, r.assignedTechnician ?? '',
      r.contactDate ?? new Date(r.createdAt).toLocaleDateString('en-IN'),
      r.status, r.estimatedCost ?? '', r.finalCost ?? '', r.deliveryCharge ?? 0,
      (r.finalCost ?? r.estimatedCost ?? 0) + (r.deliveryCharge ?? 0), r.repairPaymentStatus ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repairs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Metrics
  const totalCount = repairs.length;
  const inDiagnosticCount = repairs.filter(
    (r) => r.status === 'In Diagnostic' || r.status === 'In Repair' || r.status === 'Technician Assigned'
  ).length;
  const criticalCount = repairs.filter((r) => r.priority.includes('Critical') || r.priority.includes('Urgent')).length;
  const completedCount = repairs.filter((r) => r.status === 'Completed' || r.status === 'Calibrated & Tested').length;

  const filteredRepairs = repairs.filter((r) => {
    const matchesSearch =
      r.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.equipmentType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.brand.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus   = statusFilter   === 'all' || r.status   === statusFilter;
    const matchesPriority = priorityFilter === 'all' || r.priority === priorityFilter;
    const matchesDateFrom = !dateFrom || r.createdAt >= dateFrom;
    const matchesDateTo   = !dateTo   || r.createdAt <= dateTo + 'T23:59:59';

    return matchesSearch && matchesStatus && matchesPriority && matchesDateFrom && matchesDateTo;
  });

  const totalPages  = Math.max(1, Math.ceil(filteredRepairs.length / PAGE_SIZE));
  const safePage    = Math.min(page, totalPages);
  const pageRows    = filteredRepairs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white tracking-tight">
              Biomedical Equipment Repairs & Calibration
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-400 border border-teal-500/30">
              Live Dispatch
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Dispatch engineers, record NABL calibration results, track replacement parts, and manage workshop overhauls
          </p>
        </div>

        <div className="flex gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={exportCSV}
            disabled={filteredRepairs.length === 0}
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
            New Ticket
          </button>
          <button
            type="button"
            onClick={loadRepairs}
            className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
          >
            Refresh Log
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Tickets</div>
          <div className="text-2xl font-black text-white mt-1">{totalCount}</div>
          <div className="text-[10px] text-teal-400 mt-0.5">All service requests</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active in Service</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{inDiagnosticCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Diagnostic & overhaul</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Urgent / ICU 2-Hr</div>
          <div className="text-2xl font-black text-rose-400 mt-1">{criticalCount}</div>
          <div className="text-[10px] text-rose-300 mt-0.5">Immediate SLA priority</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Calibrated & Done</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{completedCount}</div>
          <div className="text-[10px] text-emerald-300 mt-0.5">Ready for patient return</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search by ticket #, customer, equipment, or brand..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:border-teal-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
              className="py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:border-teal-500 focus:outline-none"
            >
              <option value="all">All Urgency</option>
              <option value="Critical ICU (2 Hours)">Critical ICU (2 Hours)</option>
              <option value="Urgent (Same-Day)">Urgent (Same-Day)</option>
              <option value="Standard (24-48 hrs)">Standard (24-48 hrs)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500 font-semibold">Date:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="py-1.5 px-3 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-teal-500"
          />
          <span className="text-slate-600 text-xs">–</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="py-1.5 px-3 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-teal-500"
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
          <span className="text-[11px] text-slate-500 ml-auto">{filteredRepairs.length} ticket{filteredRepairs.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Repairs Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Ticket / Equipment</th>
                <th className="py-3 px-4">Customer & City</th>
                <th className="py-3 px-4">Contact Date</th>
                <th className="py-3 px-4">Service Type</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Assigned Tech</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Cost</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>{r.ticketNumber}</span>
                    </div>
                    <div className="text-teal-400 font-semibold mt-0.5">
                      {r.equipmentType} ({r.brand})
                    </div>
                    {r.modelOrSerial && (
                      <div className="text-[11px] text-slate-500 truncate max-w-xs">{r.modelOrSerial}</div>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-200">{r.customerName}</div>
                    <div className="text-slate-400 text-[11px]">{r.customerPhone}</div>
                    <div className="text-slate-500 text-[11px]">{r.city}</div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="text-slate-300 font-medium">
                      {r.contactDate
                        ? new Date(r.contactDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                        : new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="text-slate-300 font-medium text-[11px]">{r.serviceType}</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.priority.includes('Critical')
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : r.priority.includes('Urgent')
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {r.priority}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    {r.assignedTechnician ? (
                      <div className="text-teal-300 font-medium truncate max-w-[180px]">
                        {r.assignedTechnician}
                      </div>
                    ) : (
                      <span className="text-slate-500 italic">Unassigned</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        r.status === 'Completed' || r.status === 'Calibrated & Tested'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : r.status === 'In Diagnostic' || r.status === 'In Repair'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : r.status === 'Technician Assigned'
                          ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-200">
                      {r.finalCost ? `₹${r.finalCost}` : r.estimatedCost ? `₹${r.estimatedCost} (Est)` : '—'}
                    </div>
                    {(r.deliveryCharge ?? 0) > 0 && (
                      <div className="text-[10px] text-slate-400">
                        Delivery: ₹{(r.deliveryCharge ?? 0).toLocaleString('en-IN')}
                      </div>
                    )}
                    {(r.deliveryCharge ?? 0) > 0 && (r.finalCost || r.estimatedCost) && (
                      <div className="text-[10px] font-bold text-white">
                        Total: ₹{((r.finalCost ?? r.estimatedCost ?? 0) + (r.deliveryCharge ?? 0)).toLocaleString('en-IN')}
                      </div>
                    )}
                    {(() => {
                      const ps = r.repairPaymentStatus ?? 'Pending';
                      return (
                        <div>
                          <span className={`mt-1 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ps === 'Paid' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : ps === 'Cancelled' ? 'bg-slate-700 text-slate-400 border border-slate-600'
                            : ps === 'Link Sent' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : ps === 'Failed' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {ps === 'Paid' && r.paymentMethod ? `Paid · ${r.paymentMethod}` : ps}
                          </span>
                          {ps === 'Paid' && r.cashCollectedBy && (
                            <div className="text-[10px] text-slate-400 mt-0.5">By: {r.cashCollectedBy}</div>
                          )}
                        </div>
                      );
                    })()}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/repairs/${r.id}/receipt`}
                        className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors border border-slate-600"
                        title="View receipt"
                        target="_blank"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditInfo(r)}
                        className="py-1.5 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold text-xs border border-slate-600 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openManageModal(r)}
                        className="py-1.5 px-3 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 font-bold text-xs border border-teal-500/30 transition-colors"
                      >
                        Manage
                      </button>
                      {confirmDeleteId === r.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleDelete(r.id)}
                            className="py-1.5 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs border border-rose-500/30 transition-colors disabled:opacity-40"
                          >
                            {deleting ? '…' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="py-1.5 px-2 rounded-lg bg-slate-800 text-slate-400 font-bold text-xs border border-slate-700 transition-colors"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(r.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 transition-colors"
                          title="Delete ticket"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredRepairs.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No repair tickets match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-slate-500">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredRepairs.length)} of {filteredRepairs.length}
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

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-teal-400" />
                  Create Repair Ticket
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Walk-in, phone call, or on-site booking</p>
              </div>
              <button
                type="button"
                onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Customer Details */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Customer</p>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Name <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    value={createForm.customerName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerName: e.target.value }))}
                    placeholder="Patient / customer name"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone <span className="text-rose-400">*</span></label>
                  <input
                    type="tel"
                    value={createForm.customerPhone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerPhone: e.target.value }))}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={createForm.customerEmail}
                    onChange={(e) => setCreateForm((f) => ({ ...f, customerEmail: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">City <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    value={createForm.city}
                    onChange={(e) => setCreateForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="Mumbai, Pune, Lucknow…"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Address</label>
                  <input
                    type="text"
                    value={createForm.address}
                    onChange={(e) => setCreateForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="Street / building (optional)"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Equipment & Issue */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipment & Issue</p>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Equipment Type <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    value={createForm.equipmentType}
                    onChange={(e) => setCreateForm((f) => ({ ...f, equipmentType: e.target.value }))}
                    placeholder="Oxygen Concentrator, CPAP…"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Brand <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    value={createForm.brand}
                    onChange={(e) => setCreateForm((f) => ({ ...f, brand: e.target.value }))}
                    placeholder="Philips, ResMed, Yuwell…"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Model / Serial</label>
                  <input
                    type="text"
                    value={createForm.modelOrSerial}
                    onChange={(e) => setCreateForm((f) => ({ ...f, modelOrSerial: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Priority <span className="text-rose-400">*</span></label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as RepairPriority }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  >
                    <option>Standard (24-48 hrs)</option>
                    <option>Urgent (Same-Day)</option>
                    <option>Critical ICU (2 Hours)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Service Type <span className="text-rose-400">*</span></label>
                  <select
                    value={createForm.serviceType}
                    onChange={(e) => setCreateForm((f) => ({ ...f, serviceType: e.target.value as RepairRequest['serviceType'] }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  >
                    <option>Doorstep Inspection</option>
                    <option>Repair</option>
                    <option>Depot Overhaul</option>
                    <option>Annual Maintenance (AMC)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Issue Description — full width */}
            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Issue Description <span className="text-rose-400">*</span></label>
              <textarea
                rows={3}
                value={createForm.issueDescription}
                onChange={(e) => setCreateForm((f) => ({ ...f, issueDescription: e.target.value }))}
                placeholder="Describe the fault reported by the customer…"
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
              />
            </div>

            {/* Optional: Assign & Estimate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Pre-assign Technician</label>
                <input
                  type="text"
                  list="create-repair-technicians"
                  value={createForm.assignedTechnician}
                  onChange={(e) => setCreateForm((f) => ({ ...f, assignedTechnician: e.target.value }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
                <datalist id="create-repair-technicians">
                  {technicians.map((tech) => (
                    <option key={tech} value={tech} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Estimated Cost (₹)</label>
                <input
                  type="number"
                  value={createForm.estimatedCost}
                  onChange={(e) => setCreateForm((f) => ({ ...f, estimatedCost: e.target.value ? Number(e.target.value) : '' }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Delivery Charge (₹)</label>
                <input
                  type="number"
                  value={createForm.deliveryCharge}
                  onChange={(e) => setCreateForm((f) => ({ ...f, deliveryCharge: e.target.value ? Number(e.target.value) : '' }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Contact Date <span className="text-rose-400">*</span></label>
                <input
                  type="date"
                  value={createForm.contactDate}
                  onChange={(e) => setCreateForm((f) => ({ ...f, contactDate: e.target.value }))}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={handleCreateTicket}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-bold transition-colors"
              >
                {creating ? 'Creating…' : 'Create Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Basic Info Modal */}
      {editTicket && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white">Edit Ticket #{editTicket.ticketNumber}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Update customer details, equipment, service type or contact date</p>
              </div>
              <button type="button" onClick={() => setEditTicket(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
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
                  <label className="block font-bold text-slate-300 mb-1">City</label>
                  <input type="text" value={editForm.city} onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Address</label>
                  <input type="text" value={editForm.address} onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Contact Date</label>
                  <input type="date" value={editForm.contactDate} onChange={(e) => setEditForm((f) => ({ ...f, contactDate: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Equipment & Service</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Equipment Type</label>
                  <input type="text" value={editForm.equipmentType} onChange={(e) => setEditForm((f) => ({ ...f, equipmentType: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Brand</label>
                  <input type="text" value={editForm.brand} onChange={(e) => setEditForm((f) => ({ ...f, brand: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Model / Serial</label>
                  <input type="text" value={editForm.modelOrSerial} onChange={(e) => setEditForm((f) => ({ ...f, modelOrSerial: e.target.value }))}
                    placeholder="optional"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Priority</label>
                  <select value={editForm.priority} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as RepairPriority }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option>Standard (24-48 hrs)</option>
                    <option>Urgent (Same-Day)</option>
                    <option>Critical ICU (2 Hours)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Service Type</label>
                  <select value={editForm.serviceType} onChange={(e) => setEditForm((f) => ({ ...f, serviceType: e.target.value as RepairRequest['serviceType'] }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option>Doorstep Inspection</option>
                    <option>Repair</option>
                    <option>Depot Overhaul</option>
                    <option>Annual Maintenance (AMC)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Issue Description</label>
              <textarea rows={3} value={editForm.issueDescription} onChange={(e) => setEditForm((f) => ({ ...f, issueDescription: e.target.value }))}
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Estimated Cost (₹)</label>
                <input type="number" value={editForm.estimatedCost}
                  onChange={(e) => setEditForm((f) => ({ ...f, estimatedCost: e.target.value !== '' ? Number(e.target.value) : '' }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Final Cost (₹)</label>
                <input type="number" value={editForm.finalCost}
                  onChange={(e) => setEditForm((f) => ({ ...f, finalCost: e.target.value !== '' ? Number(e.target.value) : '' }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Delivery Charge (₹)</label>
                <input type="number" value={editForm.deliveryCharge}
                  onChange={(e) => setEditForm((f) => ({ ...f, deliveryCharge: e.target.value !== '' ? Number(e.target.value) : '' }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setEditTicket(null)} className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={savingEdit} onClick={handleSaveEditInfo}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Management Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Manage Ticket #{selectedTicket.ticketNumber}
                </h3>
                <div className="text-xs text-teal-400">
                  {selectedTicket.equipmentType} • {selectedTicket.brand}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="font-bold text-slate-400">Reported Issue:</span>
                <p className="text-slate-300 mt-0.5 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  {selectedTicket.issueDescription}
                </p>
              </div>

              {/* Clickable progress stepper — replaces the status dropdown */}
              <div>
                <label className="block font-bold text-slate-300 mb-2.5">Service Stage</label>
                <div className="grid grid-cols-6 gap-1 mb-3">
                  {(['Requested', 'Technician Assigned', 'In Diagnostic', 'In Repair', 'Calibrated & Tested', 'Completed'] as const).map((step, idx) => {
                    const pipeline = ['Requested', 'Technician Assigned', 'In Diagnostic', 'In Repair', 'Calibrated & Tested', 'Completed'];
                    const currentIdx = modalStatus === 'Awaiting Approval' ? 2 : pipeline.indexOf(modalStatus as string);
                    const isDone = idx < currentIdx;
                    const isCurrent = modalStatus === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        title={step}
                        onClick={() => setModalStatus(step)}
                        className={`flex flex-col items-center gap-1.5 p-1.5 rounded-xl transition-all ${
                          isCurrent ? 'bg-teal-500/10 ring-1 ring-teal-500/30' : 'hover:bg-slate-800/80'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${
                          isCurrent
                            ? 'bg-teal-500 text-slate-950 ring-4 ring-teal-500/20'
                            : isDone
                            ? 'bg-teal-500/20 text-teal-400'
                            : 'bg-slate-800 text-slate-500'
                        }`}>
                          {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <span className={`text-[9px] font-semibold leading-tight text-center ${
                          isCurrent ? 'text-teal-400' : isDone ? 'text-slate-400' : 'text-slate-600'
                        }`}>
                          {step}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalStatus('Awaiting Approval')}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors border ${
                      modalStatus === 'Awaiting Approval'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:border-amber-500/30 hover:text-amber-400'
                    }`}
                  >
                    Awaiting Approval
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStatus('Cancelled')}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors border ${
                      modalStatus === 'Cancelled'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:border-rose-500/30 hover:text-rose-400'
                    }`}
                  >
                    Cancelled
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Assigned Biomedical Engineer</label>
                  <input
                    type="text"
                    list="repair-technicians"
                    value={modalTech}
                    onChange={(e) => setModalTech(e.target.value)}
                    placeholder="Assign an engineer"
                    className="w-full py-2 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                  <datalist id="repair-technicians">
                    {technicians.map((tech) => (
                      <option key={tech} value={tech} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Engineer Phone</label>
                  <input
                    type="tel"
                    value={modalTechPhone}
                    onChange={(e) => setModalTechPhone(e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full py-2 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Biomedical Diagnostic Notes & Parts Replaced
                </label>
                <textarea
                  rows={3}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="e.g. Ultrasonic purity test verified 94.2%. Replaced HEPA intake filter and calibrated LINAK stroke actuator."
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Estimated Cost (₹)</label>
                  <input
                    type="number"
                    value={modalEstCost}
                    onChange={(e) => setModalEstCost(e.target.value ? Number(e.target.value) : '')}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Final Approved Cost (₹)</label>
                  <input
                    type="number"
                    value={modalFinalCost}
                    onChange={(e) => setModalFinalCost(e.target.value ? Number(e.target.value) : '')}
                    placeholder="Set when repair complete"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Delivery Charge (₹)</label>
                <input
                  type="number"
                  value={modalDeliveryCharge}
                  onChange={(e) => setModalDeliveryCharge(e.target.value ? Number(e.target.value) : '')}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              {/* Payment */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-300 flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-teal-400" /> Payment
                  </label>
                  {(() => {
                    const ps = selectedTicket.repairPaymentStatus ?? 'Pending';
                    return (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ps === 'Paid' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : ps === 'Cancelled' ? 'bg-slate-700 text-slate-400 border border-slate-600'
                        : ps === 'Link Sent' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : ps === 'Failed' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {ps === 'Paid' && selectedTicket.paymentMethod ? `Paid · ${selectedTicket.paymentMethod}` : ps}
                      </span>
                    );
                  })()}
                </div>

                {selectedTicket.repairPaymentStatus === 'Paid' ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Paid ₹{(selectedTicket.paymentAmount ?? 0).toLocaleString('en-IN')}
                    {selectedTicket.paymentMethod && <span className="text-emerald-300/70">via {selectedTicket.paymentMethod}</span>}
                    {selectedTicket.razorpayRepairPaymentId && (
                      <span className="text-slate-500"> · {selectedTicket.razorpayRepairPaymentId}</span>
                    )}
                  </div>
                ) : selectedTicket.repairPaymentStatus === 'Cancelled' ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-400">Payment cancelled</p>
                    <button
                      type="button"
                      disabled={cancelPayBusy}
                      onClick={handleResetRepairPayment}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 text-xs font-bold disabled:opacity-40"
                    >
                      Reset to Pending
                    </button>
                  </div>
                ) : (
                  <>
                    {selectedTicket.paymentLinkUrl && (
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={selectedTicket.paymentLinkUrl}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-teal-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => copyPaymentLink(selectedTicket.paymentLinkUrl!)}
                          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700"
                        >
                          Copy
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={plinkBusy || !(modalFinalCost || modalEstCost)}
                      onClick={handleGeneratePaymentLink}
                      className="w-full py-2 px-3 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-bold transition-colors"
                    >
                      {plinkBusy
                        ? 'Creating link…'
                        : selectedTicket.paymentLinkUrl
                        ? 'Resend / regenerate payment link'
                        : 'Generate & send payment link'}
                    </button>
                    <p className="text-[10px] text-slate-500">
                      Saves quote, creates Razorpay link for ₹{Number(modalFinalCost || modalEstCost || 0).toLocaleString('en-IN')} and texts it to the customer.
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-800" />
                      <span className="text-[10px] text-slate-500">or collect manually</span>
                      <div className="flex-1 h-px bg-slate-800" />
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={manualPayMethod}
                        onChange={(e) => setManualPayMethod(e.target.value)}
                        className="py-1.5 px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      >
                        <option>Cash</option>
                        <option>UPI</option>
                        <option>Bank Transfer</option>
                        <option>Cheque</option>
                      </select>
                      <input
                        type="number"
                        value={manualPayAmount}
                        onChange={(e) => setManualPayAmount(e.target.value !== '' ? Number(e.target.value) : '')}
                        placeholder="₹ amount"
                        min={1}
                        className="w-24 py-1.5 px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={markPaidBusy}
                        onClick={handleMarkRepairPaid}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs disabled:opacity-40"
                      >
                        {markPaidBusy ? 'Saving…' : 'Mark Paid'}
                      </button>
                    </div>
                    {manualPayMethod === 'Cash' && (
                      <input
                        type="text"
                        value={cashCollectedBy}
                        onChange={(e) => setCashCollectedBy(e.target.value)}
                        placeholder="Cash collected by (name)"
                        className="w-full py-1.5 px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      />
                    )}
                    <button
                      type="button"
                      disabled={cancelPayBusy}
                      onClick={handleCancelRepairPayment}
                      className="text-[10px] text-rose-400 hover:text-rose-300 disabled:opacity-40"
                    >
                      Cancel Payment
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveTicket}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
              >
                {saving ? 'Updating...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
