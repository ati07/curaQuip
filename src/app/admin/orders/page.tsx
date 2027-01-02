'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  Eye,
  X,
  FileText,
  Trash2,
  Pencil,
  Plus,
  FileDown,
  Settings,
  Link as LinkIcon,
} from 'lucide-react';
import { Order, OrderStatus, OrderItemSummary, PaymentMethod, PaymentStatus } from '@/types';
import { OrderService } from '@/services';
import { useToast } from '@/context/ToastContext';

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

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState(() => currentMonthRange().from);
  const [dateTo, setDateTo]     = useState(() => currentMonthRange().to);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Selected Order for detail view modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const blankEditItem = { productName: '', orderType: 'buy' as 'buy' | 'rent', quantity: 1, actualPrice: '' as number | '', salePrice: '' as number | '' };
  const [editForm, setEditForm] = useState({
    customerName: '', customerPhone: '', customerEmail: '',
    addressLine1: '', city: '', state: '', postalCode: '', landmark: '',
    paymentMethod: 'COD' as PaymentMethod,
    paymentStatus: 'Pending' as PaymentStatus,
    status: 'Pending' as OrderStatus,
    deliveryFee: 0,
    discount: 0,
    notes: '',
    items: [blankEditItem],
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Manage modal (status + notes + payment link)
  const [manageOrder, setManageOrder] = useState<Order | null>(null);
  const [manageStatus, setManageStatus] = useState<OrderStatus>('Pending');
  const [manageNotes, setManageNotes] = useState('');
  const [manageAmount, setManageAmount] = useState(0);
  const [savingManage, setSavingManage] = useState(false);
  const [plinkBusy, setPlinkBusy] = useState(false);
  const [manualPayMethod, setManualPayMethod] = useState('Cash');
  const [cashCollectedBy, setCashCollectedBy] = useState('');
  const [markPaidBusy, setMarkPaidBusy] = useState(false);
  const [cancelPayBusy, setCancelPayBusy] = useState(false);

  const openManageOrder = (order: Order) => {
    setManageOrder(order);
    setManageStatus(order.status);
    setManageNotes(order.notes || '');
    setManageAmount(order.totalAmount ?? order.total);
    setManualPayMethod('Cash');
    setCashCollectedBy('');
  };

  const handleSaveManage = async () => {
    if (!manageOrder) return;
    setSavingManage(true);
    try {
      const updated = await OrderService.update(manageOrder.id, { status: manageStatus, notes: manageNotes || undefined });
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === manageOrder.id ? updated : o)));
        setManageOrder(updated);
      }
      showToast('Order updated.', 'success');
    } catch {
      showToast('Failed to update order.', 'error');
    } finally {
      setSavingManage(false);
    }
  };

  const handleOrderPaymentLink = async () => {
    if (!manageOrder) return;
    if (manageAmount <= 0) { showToast('Enter a valid amount.', 'error'); return; }
    setPlinkBusy(true);
    try {
      const { shortUrl } = await OrderService.createPaymentLink(manageOrder.id, manageAmount);
      showToast('Payment link created.', 'success');
      setManageOrder((prev) => prev ? { ...prev, paymentLinkUrl: shortUrl, paymentLinkStatus: 'Link Sent' } : null);
      const data = await OrderService.getAll();
      setOrders(data);
    } catch {
      showToast('Could not create payment link.', 'error');
    } finally {
      setPlinkBusy(false);
    }
  };

  const handleMarkOrderPaid = async () => {
    if (!manageOrder) return;
    if (manageAmount <= 0) { showToast('Enter a valid amount.', 'error'); return; }
    setMarkPaidBusy(true);
    try {
      const updated = await OrderService.markPaid(manageOrder.id, manualPayMethod, manageAmount, manualPayMethod === 'Cash' ? cashCollectedBy || undefined : undefined);
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === manageOrder.id ? updated : o)));
        setManageOrder(updated);
      }
      showToast('Payment recorded.', 'success');
    } catch {
      showToast('Failed to record payment.', 'error');
    } finally {
      setMarkPaidBusy(false);
    }
  };

  const handleCancelOrderPayment = async () => {
    if (!manageOrder) return;
    setCancelPayBusy(true);
    try {
      const updated = await OrderService.cancelPayment(manageOrder.id);
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === manageOrder.id ? updated : o)));
        setManageOrder(updated);
      }
      showToast('Payment cancelled.', 'success');
    } catch {
      showToast('Failed to cancel payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  const handleResetOrderPayment = async () => {
    if (!manageOrder) return;
    setCancelPayBusy(true);
    try {
      const updated = await OrderService.resetPayment(manageOrder.id);
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === manageOrder.id ? updated : o)));
        setManageOrder(updated);
      }
      showToast('Payment reset to pending.', 'success');
    } catch {
      showToast('Failed to reset payment.', 'error');
    } finally {
      setCancelPayBusy(false);
    }
  };

  // Create order modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const blankItem = { productName: '', orderType: 'buy' as 'buy' | 'rent', quantity: 1, actualPrice: '' as number | '', salePrice: '' as number | '' };
  const [createForm, setCreateForm] = useState({
    customerName: '', customerPhone: '', customerEmail: '',
    addressLine1: '', city: '', state: '', postalCode: '', landmark: '',
    paymentMethod: 'COD' as PaymentMethod,
    paymentStatus: 'Pending' as PaymentStatus,
    status: 'Pending' as OrderStatus,
    deliveryFee: 0,
    discount: 0,
    notes: '',
    items: [{ productName: '', orderType: 'buy' as 'buy' | 'rent', quantity: 1, actualPrice: '' as number | '', salePrice: '' as number | '' }],
  });

  const resetCreateForm = () =>
    setCreateForm({
      customerName: '', customerPhone: '', customerEmail: '',
      addressLine1: '', city: '', state: '', postalCode: '', landmark: '',
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      status: 'Pending',
      deliveryFee: 0,
      discount: 0,
      notes: '',
      items: [{ productName: '', orderType: 'buy', quantity: 1, actualPrice: '', salePrice: '' }],
    });

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await OrderService.getAll();
      setOrders(data);
      setLoading(false);
    }
    load();
  }, []);

  const openEditOrder = (order: Order) => {
    setEditOrder(order);
    setEditForm({
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      addressLine1: order.shippingAddress.addressLine1,
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      landmark: order.shippingAddress.landmark || '',
      paymentMethod: (order.paymentMethod as PaymentMethod) || 'COD',
      paymentStatus: (order.paymentStatus as PaymentStatus) || 'Pending',
      status: order.status,
      deliveryFee: order.deliveryFee ?? 0,
      discount: order.discount ?? 0,
      notes: order.notes || '',
      items: order.items.length > 0
        ? order.items.map((i) => ({
            productName: i.productName,
            orderType: i.orderType,
            quantity: i.quantity,
            actualPrice: i.mrp ?? ('' as number | ''),
            salePrice: i.unitPrice as number | '',
          }))
        : [blankEditItem],
    });
  };

  const handleSaveEdit = async () => {
    if (!editOrder) return;
    setSavingEdit(true);
    try {
      const ts = Date.now();
      const orderItems: OrderItemSummary[] = editForm.items
        .filter((i) => i.productName && i.salePrice !== '')
        .map((i) => ({
          productId: `manual-${ts}-${Math.random().toString(36).slice(2, 7)}`,
          productName: i.productName,
          productImage: '',
          orderType: i.orderType,
          quantity: i.quantity,
          mrp: i.actualPrice !== '' ? Number(i.actualPrice) : undefined,
          unitPrice: Number(i.salePrice),
          totalPrice: i.quantity * Number(i.salePrice),
        }));
      const itemsToSave = orderItems.length > 0 ? orderItems : editOrder.items;
      const subtotal = itemsToSave.reduce((s, i) => s + i.totalPrice, 0);
      const total = subtotal + editForm.deliveryFee - editForm.discount;
      const updated = await OrderService.update(editOrder.id, {
        customerName: editForm.customerName,
        customerPhone: editForm.customerPhone,
        customerEmail: editForm.customerEmail,
        shippingAddress: {
          ...editOrder.shippingAddress,
          addressLine1: editForm.addressLine1,
          city: editForm.city,
          state: editForm.state,
          postalCode: editForm.postalCode,
          landmark: editForm.landmark || undefined,
        },
        items: itemsToSave,
        subtotal,
        deliveryFee: editForm.deliveryFee,
        discount: editForm.discount,
        total,
        totalAmount: total,
        paymentMethod: editForm.paymentMethod,
        paymentStatus: editForm.paymentStatus,
        status: editForm.status,
        notes: editForm.notes || undefined,
      });
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === editOrder.id ? updated : o)));
        if (selectedOrder?.id === editOrder.id) setSelectedOrder(updated);
      }
      showToast(`Order ${editOrder.orderNumber} updated.`, 'success');
      setEditOrder(null);
    } catch {
      showToast('Failed to update order.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await OrderService.delete(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      if (selectedOrder?.id === id) setSelectedOrder(null);
      showToast('Order deleted.', 'success');
    } catch {
      showToast('Failed to delete order.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const updated = await OrderService.updateStatus(orderId, status);
    if (updated) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(updated);
      }
      showToast(`Order status set to ${status}`, 'success');
    }
  };

  const handleCreateOrder = async () => {
    const { customerName, customerPhone, customerEmail, addressLine1, city, state, postalCode } = createForm;
    if (!customerName || !customerPhone || !addressLine1 || !city || !state || !postalCode) {
      showToast('Fill in all required customer and address fields.', 'error');
      return;
    }
    const validItems = createForm.items.filter((i) => i.productName && i.salePrice !== '');
    if (!validItems.length) {
      showToast('Add at least one item with a name and sale price.', 'error');
      return;
    }
    setCreating(true);
    try {
      const ts = Date.now();
      const orderItems: OrderItemSummary[] = validItems.map((i) => ({
        productId: `manual-${ts}-${Math.random().toString(36).slice(2, 7)}`,
        productName: i.productName,
        productImage: '',
        orderType: i.orderType,
        quantity: i.quantity,
        mrp: i.actualPrice !== '' ? Number(i.actualPrice) : undefined,
        unitPrice: Number(i.salePrice),
        totalPrice: i.quantity * Number(i.salePrice),
      }));
      const subtotal = orderItems.reduce((s, i) => s + i.totalPrice, 0);
      const total = subtotal + createForm.deliveryFee - createForm.discount;
      const orderType =
        orderItems.every((i) => i.orderType === 'buy') ? 'purchase' :
        orderItems.every((i) => i.orderType === 'rent') ? 'rental' : 'mixed';
      await OrderService.create({
        customerId: `cust-manual-${ts}`,
        customerName,
        customerEmail,
        customerPhone,
        items: orderItems,
        orderType,
        status: createForm.status,
        shippingAddress: {
          fullName: customerName,
          phone: customerPhone,
          email: customerEmail || undefined,
          addressLine1,
          city,
          state,
          postalCode,
          landmark: createForm.landmark || undefined,
        },
        paymentMethod: createForm.paymentMethod,
        paymentStatus: createForm.paymentStatus,
        subtotal,
        deliveryFee: createForm.deliveryFee,
        discount: createForm.discount,
        tax: 0,
        total,
        notes: createForm.notes || undefined,
      });
      showToast('Order created successfully.', 'success');
      setShowCreateModal(false);
      resetCreateForm();
      const data = await OrderService.getAll();
      setOrders(data);
    } catch {
      showToast('Failed to create order.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      'Order #', 'Date', 'Customer Name', 'Phone', 'Email',
      'Items', 'Total (INR)', 'Payment Method', 'Payment Status',
      'Order Status', 'Delivery Address', 'Notes',
    ];
    const rows = filtered.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleDateString('en-IN'),
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.items.map((i) => `${i.productName} x${i.quantity}`).join('; '),
      o.totalAmount ?? o.total,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      `${o.shippingAddress.addressLine1}, ${o.shippingAddress.city}, ${o.shippingAddress.state} - ${o.shippingAddress.postalCode}`,
      o.notes ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (dateFrom && o.createdAt < dateFrom) return false;
    if (dateTo   && o.createdAt > dateTo + 'T23:59:59') return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage    = Math.min(page, totalPages);
  const pageRows    = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-teal-400" />
            Sales
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review and manage sales orders, delivery dispatch, and payment collection.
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
            New Order
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="search"
              placeholder="Search by Order #, Patient name, Phone, Email..."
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
            <option value="all">All Order Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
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
          <span className="text-[11px] text-slate-500 ml-auto">{filtered.length} order{filtered.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
              <th className="p-4">Order #</th>
              <th className="p-4">Patient / Customer</th>
              <th className="p-4">Items Summary</th>
              <th className="p-4">Order Total</th>
              <th className="p-4">Profit</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Status Transition</th>
              <th className="p-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {pageRows.map((order) => (
              <tr key={order.id} className="hover:bg-slate-900/50">
                <td className="p-4">
                  <div className="font-mono font-bold text-white">{order.orderNumber}</div>
                  <div className="text-[10px] text-slate-500">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-slate-200">{order.customerName}</div>
                  <div className="text-[10px] text-slate-400">{order.customerPhone}</div>
                </td>
                <td className="p-4 text-slate-300 max-w-[200px] truncate">
                  {order.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}
                </td>
                <td className="p-4">
                  <div className="font-bold text-white">₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}</div>
                  {(order.deliveryFee ?? 0) > 0 && (
                    <div className="text-[10px] text-slate-400">Delivery: ₹{(order.deliveryFee ?? 0).toLocaleString('en-IN')}</div>
                  )}
                </td>
                <td className="p-4">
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
                <td className="p-4">
                  {(() => {
                    const isPaid = String(order.paymentStatus).toLowerCase() === 'paid' || order.paymentLinkStatus === 'Paid';
                    const isCancelled = order.paymentStatus === 'Cancelled';
                    const isLinkSent = !isPaid && order.paymentLinkStatus === 'Link Sent';
                    return (
                      <div>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          isPaid ? 'bg-emerald-500/10 text-emerald-400'
                          : isCancelled ? 'bg-slate-700 text-slate-400'
                          : isLinkSent ? 'bg-blue-500/10 text-blue-400'
                          : 'bg-amber-500/10 text-amber-400'
                        }`}>
                          {isPaid ? `Paid · ${order.paymentMethod}`
                          : isCancelled ? 'Cancelled'
                          : isLinkSent ? `${order.paymentMethod} · Link Sent`
                          : `${order.paymentMethod} · Pending`}
                        </span>
                        {isPaid && order.cashCollectedBy && (
                          <div className="text-[10px] text-slate-400 mt-0.5">By: {order.cashCollectedBy}</div>
                        )}
                      </div>
                    );
                  })()}
                </td>
                <td className="p-4">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border outline-hidden ${
                      order.status === 'Delivered'
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                        : order.status === 'Dispatched'
                        ? 'bg-sky-500/15 border-sky-500/30 text-sky-400'
                        : order.status === 'Confirmed'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/admin/orders/${order.id}/receipt`}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                      title="View receipt"
                      target="_blank"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openManageOrder(order)}
                      className="p-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/20 transition-colors"
                      title="Manage order (status, notes, payment link)"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 transition-colors"
                      title="View full order details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditOrder(order)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                      title="Edit order"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === order.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => handleDelete(order.id)}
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
                        onClick={() => setConfirmDeleteId(order.id)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 transition-colors"
                        title="Delete order"
                      >
                        <Trash2 className="w-4 h-4" />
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

      {/* Edit Order Modal */}
      {editOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-teal-400" /> Edit Order #{editOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Update customer, items, pricing and payment details</p>
              </div>
              <button type="button" onClick={() => setEditOrder(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Customer */}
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
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Payment Method</label>
                  <select value={editForm.paymentMethod} onChange={(e) => setEditForm((f) => ({ ...f, paymentMethod: e.target.value as PaymentMethod }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="COD">Cash on Delivery (COD)</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="NetBanking">Net Banking</option>
                    <option value="hospital_invoice">Hospital Invoice</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Payment Status</label>
                  <select value={editForm.paymentStatus} onChange={(e) => setEditForm((f) => ({ ...f, paymentStatus: e.target.value as PaymentStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Order Status</label>
                  <select value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as OrderStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Processing">Processing</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Delivery Address</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Address Line</label>
                  <input type="text" value={editForm.addressLine1} onChange={(e) => setEditForm((f) => ({ ...f, addressLine1: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">City</label>
                    <input type="text" value={editForm.city} onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">State</label>
                    <input type="text" value={editForm.state} onChange={(e) => setEditForm((f) => ({ ...f, state: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">PIN Code</label>
                    <input type="text" value={editForm.postalCode} onChange={(e) => setEditForm((f) => ({ ...f, postalCode: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Landmark</label>
                    <input type="text" value={editForm.landmark} onChange={(e) => setEditForm((f) => ({ ...f, landmark: e.target.value }))}
                      placeholder="optional"
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Delivery Fee (₹)</label>
                    <input type="number" value={editForm.deliveryFee} onChange={(e) => setEditForm((f) => ({ ...f, deliveryFee: Number(e.target.value) || 0 }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Discount (₹)</label>
                    <input type="number" value={editForm.discount} onChange={(e) => setEditForm((f) => ({ ...f, discount: Number(e.target.value) || 0 }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Items</p>
                <button type="button"
                  onClick={() => setEditForm((f) => ({ ...f, items: [...f.items, { productName: '', orderType: 'buy', quantity: 1, actualPrice: '', salePrice: '' }] }))}
                  className="text-teal-400 hover:text-teal-300 text-[11px] font-bold">
                  + Add Item
                </button>
              </div>
              {editForm.items.map((item, idx) => {
                const actual = Number(item.actualPrice || 0);
                const sale = Number(item.salePrice || 0);
                const profit = (sale - actual) * item.quantity;
                const hasProfit = actual > 0 && sale > 0;
                return (
                  <div key={idx} className="space-y-1.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="grid grid-cols-[1fr_70px_50px_28px] gap-2 items-center">
                      <input type="text" value={item.productName}
                        onChange={(e) => setEditForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], productName: e.target.value }; return { ...f, items }; })}
                        placeholder="Product / equipment name"
                        className="py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      <select value={item.orderType}
                        onChange={(e) => setEditForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], orderType: e.target.value as 'buy' | 'rent' }; return { ...f, items }; })}
                        className="py-2 px-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                        <option value="buy">Buy</option>
                        <option value="rent">Rent</option>
                      </select>
                      <input type="number" value={item.quantity} min={1}
                        onChange={(e) => setEditForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], quantity: Math.max(1, Number(e.target.value)) }; return { ...f, items }; })}
                        className="py-2 px-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs text-center focus:border-teal-500 focus:outline-none" />
                      {editForm.items.length > 1 ? (
                        <button type="button"
                          onClick={() => setEditForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                          className="text-rose-500 hover:text-rose-400 text-[13px] font-bold leading-none">×</button>
                      ) : <div />}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Actual / Cost Price (₹)</label>
                        <input type="number" value={item.actualPrice} placeholder="Your cost"
                          onChange={(e) => setEditForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], actualPrice: e.target.value !== '' ? Number(e.target.value) : '' }; return { ...f, items }; })}
                          className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Sale Price (₹)</label>
                        <input type="number" value={item.salePrice} placeholder="Customer pays"
                          onChange={(e) => setEditForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], salePrice: e.target.value !== '' ? Number(e.target.value) : '' }; return { ...f, items }; })}
                          className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      </div>
                    </div>
                    {hasProfit && (
                      <div className={`text-[10px] font-bold ${profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        Profit: {profit >= 0 ? '+' : ''}₹{profit.toLocaleString('en-IN')} {profit < 0 ? '(loss)' : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Notes / Delivery Instructions</label>
              <textarea rows={2} value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="optional"
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
            </div>

            {(() => {
              const subtotal = editForm.items.reduce((s, i) => s + (i.quantity * Number(i.salePrice || 0)), 0);
              const totalProfit = editForm.items.reduce((s, i) => {
                const a = Number(i.actualPrice || 0);
                const p = Number(i.salePrice || 0);
                return s + (a > 0 && p > 0 ? (p - a) * i.quantity : 0);
              }, 0);
              const total = subtotal + editForm.deliveryFee - editForm.discount;
              return subtotal > 0 ? (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span><span className="text-white font-medium">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {editForm.deliveryFee > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Delivery Fee</span><span className="text-white font-medium">+₹{editForm.deliveryFee.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {editForm.discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span><span className="font-medium">−₹{editForm.discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {totalProfit !== 0 && (
                    <div className={`flex justify-between font-bold ${totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <span>Total Profit</span><span>{totalProfit >= 0 ? '+' : ''}₹{totalProfit.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-sm text-teal-400 border-t border-slate-800 pt-1.5 mt-1">
                    <span>Order Total</span><span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setEditOrder(null)} className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={savingEdit} onClick={handleSaveEdit}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-teal-400" /> Create Manual Order
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Walk-in, phone, or offline booking</p>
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
                  <label className="block font-bold text-slate-300 mb-1">Payment Method</label>
                  <select value={createForm.paymentMethod}
                    onChange={(e) => setCreateForm((f) => ({ ...f, paymentMethod: e.target.value as PaymentMethod }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="COD">Cash on Delivery (COD)</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="NetBanking">Net Banking</option>
                    <option value="hospital_invoice">Hospital Invoice</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Payment Status</label>
                  <select value={createForm.paymentStatus}
                    onChange={(e) => setCreateForm((f) => ({ ...f, paymentStatus: e.target.value as PaymentStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Order Status</label>
                  <select value={createForm.status}
                    onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value as OrderStatus }))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Processing">Processing</option>
                  </select>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Delivery Address</p>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Address Line <span className="text-rose-400">*</span></label>
                  <input type="text" value={createForm.addressLine1}
                    onChange={(e) => setCreateForm((f) => ({ ...f, addressLine1: e.target.value }))}
                    placeholder="Street / building / floor"
                    className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">City <span className="text-rose-400">*</span></label>
                    <input type="text" value={createForm.city}
                      onChange={(e) => setCreateForm((f) => ({ ...f, city: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">State <span className="text-rose-400">*</span></label>
                    <input type="text" value={createForm.state}
                      onChange={(e) => setCreateForm((f) => ({ ...f, state: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">PIN Code <span className="text-rose-400">*</span></label>
                    <input type="text" value={createForm.postalCode}
                      onChange={(e) => setCreateForm((f) => ({ ...f, postalCode: e.target.value }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Landmark</label>
                    <input type="text" value={createForm.landmark}
                      onChange={(e) => setCreateForm((f) => ({ ...f, landmark: e.target.value }))}
                      placeholder="optional"
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Delivery Fee (₹)</label>
                    <input type="number" value={createForm.deliveryFee}
                      onChange={(e) => setCreateForm((f) => ({ ...f, deliveryFee: Number(e.target.value) || 0 }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Discount (₹)</label>
                    <input type="number" value={createForm.discount}
                      onChange={(e) => setCreateForm((f) => ({ ...f, discount: Number(e.target.value) || 0 }))}
                      className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Items <span className="text-rose-400">*</span></p>
                <button type="button"
                  onClick={() => setCreateForm((f) => ({ ...f, items: [...f.items, { productName: '', orderType: 'buy', quantity: 1, actualPrice: '', salePrice: '' }] }))}
                  className="text-teal-400 hover:text-teal-300 text-[11px] font-bold">
                  + Add Item
                </button>
              </div>
              {createForm.items.map((item, idx) => {
                const actual = Number(item.actualPrice || 0);
                const sale = Number(item.salePrice || 0);
                const profit = (sale - actual) * item.quantity;
                const hasProfit = actual > 0 && sale > 0;
                return (
                  <div key={idx} className="space-y-1.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="grid grid-cols-[1fr_70px_50px_28px] gap-2 items-center">
                      <input type="text" value={item.productName}
                        onChange={(e) => setCreateForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], productName: e.target.value }; return { ...f, items }; })}
                        placeholder="Product / equipment name"
                        className="py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      <select value={item.orderType}
                        onChange={(e) => setCreateForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], orderType: e.target.value as 'buy' | 'rent' }; return { ...f, items }; })}
                        className="py-2 px-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none">
                        <option value="buy">Buy</option>
                        <option value="rent">Rent</option>
                      </select>
                      <input type="number" value={item.quantity} min={1}
                        onChange={(e) => setCreateForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], quantity: Math.max(1, Number(e.target.value)) }; return { ...f, items }; })}
                        className="py-2 px-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs text-center focus:border-teal-500 focus:outline-none" />
                      {createForm.items.length > 1 ? (
                        <button type="button"
                          onClick={() => setCreateForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                          className="text-rose-500 hover:text-rose-400 text-[13px] font-bold leading-none">×</button>
                      ) : <div />}
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Actual / Cost Price (₹)</label>
                        <input type="number" value={item.actualPrice} placeholder="Your cost"
                          onChange={(e) => setCreateForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], actualPrice: e.target.value !== '' ? Number(e.target.value) : '' }; return { ...f, items }; })}
                          className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Sale Price (₹) <span className="text-rose-400">*</span></label>
                        <input type="number" value={item.salePrice} placeholder="Customer pays"
                          onChange={(e) => setCreateForm((f) => { const items = [...f.items]; items[idx] = { ...items[idx], salePrice: e.target.value !== '' ? Number(e.target.value) : '' }; return { ...f, items }; })}
                          className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
                      </div>
                    </div>
                    {hasProfit && (
                      <div className={`text-[10px] font-bold ${profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        Profit: {profit >= 0 ? '+' : ''}₹{profit.toLocaleString('en-IN')} {profit < 0 ? '(loss)' : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Notes + Total preview */}
            <div className="text-xs">
              <label className="block font-bold text-slate-300 mb-1">Notes / Delivery Instructions</label>
              <textarea rows={2} value={createForm.notes}
                onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="optional"
                className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none" />
            </div>

            {(() => {
              const subtotal = createForm.items.reduce((s, i) => s + (i.quantity * Number(i.salePrice || 0)), 0);
              const totalProfit = createForm.items.reduce((s, i) => {
                const a = Number(i.actualPrice || 0);
                const p = Number(i.salePrice || 0);
                return s + (a > 0 && p > 0 ? (p - a) * i.quantity : 0);
              }, 0);
              const total = subtotal + createForm.deliveryFee - createForm.discount;
              return subtotal > 0 ? (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span><span className="text-white font-medium">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {createForm.deliveryFee > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Delivery Fee</span><span className="text-white font-medium">+₹{createForm.deliveryFee.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {createForm.discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span><span className="font-medium">−₹{createForm.discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {totalProfit !== 0 && (
                    <div className={`flex justify-between font-bold ${totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <span>Total Profit</span><span>{totalProfit >= 0 ? '+' : ''}₹{totalProfit.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-sm text-teal-400 border-t border-slate-800 pt-1.5 mt-1">
                    <span>Order Total</span><span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => { setShowCreateModal(false); resetCreateForm(); }}
                className="py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-bold">Cancel</button>
              <button type="button" disabled={creating} onClick={handleCreateOrder}
                className="py-2 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors">
                {creating ? 'Creating…' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Order Modal */}
      {manageOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full text-white space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-teal-400" /> Manage Order
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{manageOrder.orderNumber} · {manageOrder.customerName}</p>
              </div>
              <button type="button" onClick={() => setManageOrder(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Order Status</label>
                <select
                  value={manageStatus}
                  onChange={(e) => setManageStatus(e.target.value as OrderStatus)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Processing">Processing</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Notes / Instructions</label>
                <textarea
                  rows={3}
                  value={manageNotes}
                  onChange={(e) => setManageNotes(e.target.value)}
                  placeholder="Delivery instructions, remarks, etc."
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
                {String(manageOrder.paymentStatus).toLowerCase() === 'paid' || manageOrder.paymentLinkStatus === 'Paid' ? (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="text-emerald-400 font-bold text-xs">
                        Paid{manageOrder.totalAmount ? ` ₹${(manageOrder.totalAmount).toLocaleString('en-IN')}` : ''}
                      </span>
                      {manageOrder.paymentMethod && (
                        <span className="text-emerald-300/70 text-[10px] ml-1.5">via {manageOrder.paymentMethod}</span>
                      )}
                    </div>
                  </div>
                ) : manageOrder.paymentStatus === 'Cancelled' ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800 border border-slate-700">
                      <X className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-400 font-bold text-xs">Payment cancelled</span>
                    </div>
                    <button
                      type="button"
                      disabled={cancelPayBusy}
                      onClick={handleResetOrderPayment}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 text-xs font-bold disabled:opacity-40"
                    >
                      Reset to Pending
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">Amount (₹)</label>
                      <input
                        type="number"
                        value={manageAmount}
                        onChange={(e) => setManageAmount(Number(e.target.value) || 0)}
                        min={1}
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    {manageOrder.paymentLinkUrl && (
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={manageOrder.paymentLinkUrl}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-teal-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard.writeText(manageOrder.paymentLinkUrl!); showToast('Link copied.', 'success'); }}
                          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700"
                        >
                          Copy
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={plinkBusy}
                      onClick={handleOrderPaymentLink}
                      className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 font-bold text-xs disabled:opacity-40"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      {plinkBusy ? 'Generating…' : manageOrder.paymentLinkUrl ? 'Regenerate Payment Link' : 'Generate Payment Link'}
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
                        onClick={handleMarkOrderPaid}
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
                      onClick={handleCancelOrderPayment}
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

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full text-white space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white">
                  Order Details — {selectedOrder.orderNumber}
                </h2>
                <div className="text-[11px] text-slate-400">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Shipping */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-teal-400 mb-1">Customer / Patient:</div>
                <div className="font-bold text-white">{selectedOrder.customerName}</div>
                <div className="text-slate-400">{selectedOrder.customerEmail}</div>
                <div className="text-slate-400">{selectedOrder.customerPhone}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-teal-400 mb-1">Delivery Address:</div>
                <div className="text-slate-300">
                  {selectedOrder.shippingAddress.addressLine1}
                  <br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} -{' '}
                  {selectedOrder.shippingAddress.postalCode}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              <div className="font-bold text-slate-300">Booked Equipment:</div>
              <div className="divide-y divide-slate-800">
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white">{item.productName}</div>
                      <div className="text-[11px] text-slate-400">
                        {item.orderType === 'rent' ? `Rental: ${item.rentalDuration}` : 'Purchase'} × {item.quantity}
                      </div>
                    </div>
                    <div className="font-bold text-white">
                      ₹{item.totalPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-between font-bold text-sm text-white">
                <span>Grand Total:</span>
                <span className="text-teal-400">₹{(selectedOrder.totalAmount ?? selectedOrder.total).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Notes */}
            {selectedOrder.notes && (
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400">
                <strong className="text-slate-300">Logistics &amp; Bedside Notes:</strong> {selectedOrder.notes}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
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
