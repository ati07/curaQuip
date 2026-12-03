'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Search, X, Pencil, Trash2, Phone, Mail,
  ShoppingBag, Sparkles, Wrench, UserPlus, CalendarClock, FileDown,
} from 'lucide-react';
import { FollowUpRecord, FollowUpStatus, RentalRecord, RepairRequest, Order } from '@/types';
import { FollowUpService, RentalService, RepairService, OrderService } from '@/services';
import { useToast } from '@/context/ToastContext';

// ---- types ----
interface CustomerEntry {
  phone: string;
  name: string;
  email?: string;
  status: FollowUpStatus;
  notes?: string;
  followUpDate?: string;
  followUpId?: string;
  isManual: boolean;
  rentals: RentalRecord[];
  repairs: RepairRequest[];
  orders: Order[];
  lastActivity: string;
}

// ---- helpers ----
const STATUS_STYLES: Record<FollowUpStatus, string> = {
  'Pending':       'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Follow Up':     'bg-violet-500/15 text-violet-400 border-violet-500/30',
  'Contacted':     'bg-sky-500/15 text-sky-400 border-sky-500/30',
  'Active':        'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Converted':     'bg-teal-500/15 text-teal-400 border-teal-500/30',
  'Not Interested':'bg-slate-700/50 text-slate-400 border-slate-600',
};

const ALL_STATUSES: FollowUpStatus[] = ['Pending', 'Follow Up', 'Contacted', 'Active', 'Converted', 'Not Interested'];

function deriveStatus(entry: Omit<CustomerEntry, 'status' | 'followUpId' | 'isManual'>): FollowUpStatus {
  const hasActiveRental = entry.rentals.some((r) => r.status === 'Active' || r.status === 'Dispatched');
  const hasActiveRepair = entry.repairs.some((r) => r.status !== 'Cancelled' && r.status !== 'Completed');
  if (hasActiveRental || hasActiveRepair) return 'Active';
  if (entry.orders.length > 0 || entry.rentals.length > 0 || entry.repairs.length > 0) return 'Converted';
  return 'Pending';
}

export default function FollowUpsPage() {
  const { showToast } = useToast();
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>([]);
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', phone: '', email: '', notes: '', followUpDate: '', status: 'Pending' as FollowUpStatus,
  });

  // Edit modal
  const [editEntry, setEditEntry] = useState<CustomerEntry | null>(null);
  const [editForm, setEditForm] = useState({
    status: 'Pending' as FollowUpStatus, notes: '', followUpDate: '',
  });
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Detail expand
  const [expandedPhone, setExpandedPhone] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [fu, ren, rep, ord] = await Promise.all([
        FollowUpService.getAll(),
        RentalService.getAll(),
        RepairService.getAll(),
        OrderService.getAll(),
      ]);
      setFollowUps(fu);
      setRentals(ren);
      setRepairs(rep);
      setOrders(ord);
      setLoading(false);
    }
    load();
  }, []);

  // Build unified customer list keyed by phone
  const customers = useMemo<CustomerEntry[]>(() => {
    const map = new Map<string, CustomerEntry>();

    const normalize = (p: string) => p.replace(/\s+/g, '').replace(/^\+91/, '');

    // Seed from FollowUp records first (manual + overrides)
    for (const fu of followUps) {
      const key = normalize(fu.phone);
      map.set(key, {
        phone: fu.phone,
        name: fu.name,
        email: fu.email,
        status: fu.status,
        notes: fu.notes,
        followUpDate: fu.followUpDate,
        followUpId: fu.id,
        isManual: fu.isManual,
        rentals: [],
        repairs: [],
        orders: [],
        lastActivity: fu.createdAt,
      });
    }

    // Merge rentals
    for (const r of rentals) {
      const key = normalize(r.customerPhone || r.patientPhone || '');
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          phone: r.customerPhone || r.patientPhone || '',
          name: r.customerName,
          email: r.customerEmail || undefined,
          status: 'Pending',
          isManual: false,
          rentals: [],
          repairs: [],
          orders: [],
          lastActivity: '',
        });
      }
      const entry = map.get(key)!;
      entry.rentals.push(r);
      if (!entry.lastActivity || r.startDate > entry.lastActivity) entry.lastActivity = r.startDate;
    }

    // Merge repairs
    for (const r of repairs) {
      const key = normalize(r.customerPhone || '');
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          phone: r.customerPhone || '',
          name: r.customerName,
          email: r.customerEmail || undefined,
          status: 'Pending',
          isManual: false,
          rentals: [],
          repairs: [],
          orders: [],
          lastActivity: '',
        });
      }
      const entry = map.get(key)!;
      entry.repairs.push(r);
      if (!entry.lastActivity || r.createdAt > entry.lastActivity) entry.lastActivity = r.createdAt;
    }

    // Merge orders
    for (const o of orders) {
      const key = normalize(o.customerPhone || '');
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          phone: o.customerPhone || '',
          name: o.customerName,
          email: o.customerEmail || undefined,
          status: 'Pending',
          isManual: false,
          rentals: [],
          repairs: [],
          orders: [],
          lastActivity: '',
        });
      }
      const entry = map.get(key)!;
      entry.orders.push(o);
      if (!entry.lastActivity || o.createdAt > entry.lastActivity) entry.lastActivity = o.createdAt;
    }

    // For entries without a FollowUp record, derive status from activity
    for (const [, entry] of map) {
      if (!entry.followUpId) {
        entry.status = deriveStatus(entry);
      }
    }

    return Array.from(map.values()).sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
  }, [followUps, rentals, repairs, orders]);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.email ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, statusFilter, searchTerm]);

  const handleCreate = async () => {
    if (!createForm.name || !createForm.phone) { showToast('Name and phone are required.', 'error'); return; }
    setCreating(true);
    try {
      const record = await FollowUpService.create({
        phone: createForm.phone,
        name: createForm.name,
        email: createForm.email || undefined,
        status: createForm.status,
        notes: createForm.notes || undefined,
        followUpDate: createForm.followUpDate || undefined,
        isManual: true,
      });
      setFollowUps((prev) => [record, ...prev]);
      setShowCreate(false);
      setCreateForm({ name: '', phone: '', email: '', notes: '', followUpDate: '', status: 'Pending' });
      showToast('Customer added.', 'success');
    } catch {
      showToast('Failed to add customer.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (entry: CustomerEntry) => {
    setEditEntry(entry);
    setEditForm({ status: entry.status, notes: entry.notes || '', followUpDate: entry.followUpDate || '' });
  };

  const handleSaveEdit = async () => {
    if (!editEntry) return;
    setSaving(true);
    try {
      const record = await FollowUpService.upsertByPhone(editEntry.phone, {
        name: editEntry.name,
        email: editEntry.email,
        status: editForm.status,
        notes: editForm.notes || undefined,
        followUpDate: editForm.followUpDate || undefined,
        isManual: editEntry.isManual,
      });
      setFollowUps((prev) => {
        const idx = prev.findIndex((f) => f.phone === record.phone);
        if (idx >= 0) { const next = [...prev]; next[idx] = record; return next; }
        return [record, ...prev];
      });
      setEditEntry(null);
      showToast('Follow-up updated.', 'success');
    } catch {
      showToast('Failed to update.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await FollowUpService.delete(id);
      setFollowUps((prev) => prev.filter((f) => f.id !== id));
      showToast('Deleted.', 'success');
    } catch {
      showToast('Failed to delete.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const exportCSV = () => {
    const headers = [
      'Name', 'Phone', 'Email', 'Status', 'Follow-up Date', 'Notes',
      'Rentals', 'Repairs', 'Sales', 'Last Activity',
    ];
    const rows = filtered.map((c) => [
      c.name,
      c.phone,
      c.email ?? '',
      c.status,
      c.followUpDate ?? '',
      c.notes ?? '',
      c.rentals.length,
      c.repairs.length,
      c.orders.length,
      c.lastActivity,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `followup-customers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: customers.length };
    for (const c of customers) counts[c.status] = (counts[c.status] ?? 0) + 1;
    return counts;
  }, [customers]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-400" />
            Follow-up Customer Directory
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Unified view of all customers — rentals, repairs, sales, and pending leads.
          </p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={exportCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Customer
          </button>
        </div>
      </div>

      {/* Status filter chips */}
      <div className="flex flex-wrap gap-2">
        {(['all', ...ALL_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
              statusFilter === s
                ? 'bg-teal-500 border-teal-500 text-slate-950'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {s === 'all' ? 'All' : s}
            {statusCounts[s] !== undefined && (
              <span className="ml-1 opacity-70">({statusCounts[s]})</span>
            )}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <input
          type="search"
          placeholder="Search by name, phone, or email…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
        />
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
      </div>

      {/* Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No customers found.</div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="p-4">Customer</th>
                <th className="p-4">Sources</th>
                <th className="p-4">Status</th>
                <th className="p-4 hidden md:table-cell">Follow-up Date</th>
                <th className="p-4 hidden lg:table-cell">Notes</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {filtered.map((entry) => (
                <React.Fragment key={entry.phone}>
                  <tr
                    className="hover:bg-slate-900/50 cursor-pointer"
                    onClick={() => setExpandedPhone(expandedPhone === entry.phone ? null : entry.phone)}
                  >
                    <td className="p-4">
                      <div className="font-bold text-white">{entry.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-2.5 h-2.5" /> {entry.phone}
                      </div>
                      {entry.email && (
                        <div className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Mail className="w-2.5 h-2.5" /> {entry.email}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {entry.rentals.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/20 text-[10px] font-bold">
                            <Sparkles className="w-2.5 h-2.5" /> Rental ×{entry.rentals.length}
                          </span>
                        )}
                        {entry.repairs.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                            <Wrench className="w-2.5 h-2.5" /> Repair ×{entry.repairs.length}
                          </span>
                        )}
                        {entry.orders.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                            <ShoppingBag className="w-2.5 h-2.5" /> Sale ×{entry.orders.length}
                          </span>
                        )}
                        {entry.isManual && entry.rentals.length === 0 && entry.repairs.length === 0 && entry.orders.length === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/20 text-[10px] font-bold">
                            Lead
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_STYLES[entry.status]}`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="p-4 hidden md:table-cell text-slate-400">
                      {entry.followUpDate ? (
                        <span className="flex items-center gap-1">
                          <CalendarClock className="w-3 h-3 text-violet-400" />
                          {entry.followUpDate}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="p-4 hidden lg:table-cell text-slate-400 max-w-[200px] truncate">
                      {entry.notes || '—'}
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                          title="Edit follow-up"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {entry.followUpId && (
                          confirmDelete === entry.followUpId ? (
                            <div className="flex items-center gap-1">
                              <button type="button" disabled={deleting} onClick={() => handleDelete(entry.followUpId!)}
                                className="py-1 px-2.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-[11px] border border-rose-500/30 disabled:opacity-40">
                                {deleting ? '…' : 'Yes'}
                              </button>
                              <button type="button" onClick={() => setConfirmDelete(null)}
                                className="py-1 px-2 rounded-lg bg-slate-800 text-slate-400 font-bold text-[11px] border border-slate-700">
                                No
                              </button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setConfirmDelete(entry.followUpId!)}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 transition-colors"
                              title="Remove">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Expanded activity row */}
                  {expandedPhone === entry.phone && (
                    <tr className="bg-slate-900/60">
                      <td colSpan={6} className="px-6 py-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                          {/* Rentals */}
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-sky-400" /> Rentals
                            </p>
                            {entry.rentals.length === 0 ? (
                              <p className="text-slate-600">None</p>
                            ) : entry.rentals.map((r) => (
                              <div key={r.id} className="mb-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800">
                                <div className="font-bold text-white truncate">{r.productName}</div>
                                <div className="text-slate-400">{r.startDate} → {r.endDate}</div>
                                <div className="text-teal-400 font-bold">₹{r.totalAmount.toLocaleString('en-IN')} · {r.status}</div>
                              </div>
                            ))}
                          </div>
                          {/* Repairs */}
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                              <Wrench className="w-3 h-3 text-amber-400" /> Repairs
                            </p>
                            {entry.repairs.length === 0 ? (
                              <p className="text-slate-600">None</p>
                            ) : entry.repairs.map((r) => (
                              <div key={r.id} className="mb-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800">
                                <div className="font-bold text-white truncate">{r.brand} {r.equipmentType}</div>
                                <div className="text-amber-400">{r.status}</div>
                                {r.finalCost && <div className="text-teal-400 font-bold">₹{r.finalCost.toLocaleString('en-IN')}</div>}
                              </div>
                            ))}
                          </div>
                          {/* Orders */}
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3 text-emerald-400" /> Orders
                            </p>
                            {entry.orders.length === 0 ? (
                              <p className="text-slate-600">None</p>
                            ) : entry.orders.map((o) => (
                              <div key={o.id} className="mb-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800">
                                <div className="font-bold text-white">#{o.orderNumber}</div>
                                <div className="text-emerald-400">{o.status}</div>
                                <div className="text-teal-400 font-bold">₹{o.total.toLocaleString('en-IN')}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-400" /> Add Pending Customer
              </h3>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Name <span className="text-rose-400">*</span></label>
                  <input type="text" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Customer name"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone <span className="text-rose-400">*</span></label>
                  <input type="tel" value={createForm.phone} onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Email</label>
                <input type="email" value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="optional"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Status</label>
                  <select value={createForm.status} onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value as FollowUpStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Follow-up Date</label>
                  <input type="date" value={createForm.followUpDate} onChange={(e) => setCreateForm((f) => ({ ...f, followUpDate: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Notes</label>
                <textarea rows={2} value={createForm.notes} onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Inquiry details, source, requirements…"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setShowCreate(false)} className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={creating} onClick={handleCreate}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {creating ? 'Adding…' : 'Add Customer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editEntry && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-teal-400" /> Edit Follow-up
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{editEntry.name} · {editEntry.phone}</p>
              </div>
              <button type="button" onClick={() => setEditEntry(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Status</label>
                <select value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as FollowUpStatus }))}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                  {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Follow-up Date</label>
                <input type="date" value={editForm.followUpDate} onChange={(e) => setEditForm((f) => ({ ...f, followUpDate: e.target.value }))}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Notes</label>
                <textarea rows={3} value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Call notes, next action…"
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setEditEntry(null)} className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSaveEdit}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
