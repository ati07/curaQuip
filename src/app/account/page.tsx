'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Order, RentalRecord, RepairRequest } from '@/types';
import { OrderService, RentalService, RepairService } from '@/services';
import {
  User,
  Package,
  Sparkles,
  MapPin,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Plus,
  Edit,
  Building2,
  Wrench,
  AlertCircle,
  LayoutGrid,
  FileText,
} from 'lucide-react';

export default function AccountPage() {
  const { user, customerProfile, updateProfile, isAdmin, resendVerification } = useAuth();
  const { showToast } = useToast();

  const [resending, setResending] = useState(false);
  const handleResendVerification = async () => {
    setResending(true);
    await resendVerification();
    setResending(false);
  };

  const [orders, setOrders] = useState<Order[]>([]);
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'profile' | 'orders' | 'rentals' | 'repairs' | 'addresses'>('overview');

  // Edit profile form
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prevUserId, setPrevUserId] = useState(user?.id);

  if (user && prevUserId !== user.id) {
    setPrevUserId(user.id);
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
  }

  // Rental Extension Modal state
  const [extendingRental, setExtendingRental] = useState<RentalRecord | null>(null);
  const [monthsToAdd, setMonthsToAdd] = useState(1);

  useEffect(() => {
    async function load() {
      if (user) {
        const [userOrders, userRentals, userRepairs] = await Promise.all([
          OrderService.getAll(),
          RentalService.getAll(),
          RepairService.getAll(),
        ]);
        setOrders(userOrders);
        setRentals(userRentals);
        setRepairs(userRepairs);
      }
    }
    load();
  }, [user]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, email, phone });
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

  const handleRequestReturn = (rentalId: string) => {
    showToast('Pickup request logged! Biomedical logistics team will contact you within 2 hours.', 'success');
    RentalService.updateStatus(rentalId, 'Returned');
    setRentals((prev) =>
      prev.map((r) => (r.id === rentalId ? { ...r, status: 'Returned' } : r))
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Email verification reminder */}
        {user && !user.emailVerified && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5 text-amber-900">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Please verify your email address</p>
                <p className="text-amber-800/90">
                  We sent a verification link to {user.email}. Verify to secure your account.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="shrink-0 py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-white font-bold text-xs transition-colors self-start sm:self-auto"
            >
              {resending ? 'Sending…' : 'Resend email'}
            </button>
          </div>
        )}

        {/* Account Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-teal-600 text-white font-black text-2xl flex items-center justify-center shadow-md shadow-teal-600/20">
                {name ? name.charAt(0) : 'C'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900">{name}</h1>
                  {user?.emailVerified ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                      <CheckCircle2 className="w-3 h-3" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      <AlertCircle className="w-3 h-3" /> Email unverified
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {email} • {phone}
                </div>
              </div>
            </div>

            {/* Admin shortcut — only for staff/admin sessions */}
            {isAdmin && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <Link
                  href="/admin"
                  className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <Building2 className="w-3.5 h-3.5 text-teal-400" />
                  Go to Admin Dashboard
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 overflow-x-auto gap-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4" /> Dashboard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" /> Order History ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rentals')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'rentals'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-teal-600" /> Active Rentals ({rentals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('repairs')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'repairs'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-4 h-4 text-teal-600" /> Equipment Repairs ({repairs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'profile'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" /> Personal Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('addresses')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === 'addresses'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4" /> Saved Addresses ({customerProfile?.addresses.length || 1})
          </button>
        </div>

        {/* Tab 0: Dashboard Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Orders',
                  value: orders.length,
                  icon: Package,
                  onClick: () => setActiveTab('orders'),
                },
                {
                  label: 'Active Rentals',
                  value: rentals.filter((r) => r.status === 'Active' || r.status === 'Upcoming').length,
                  icon: Sparkles,
                  onClick: () => setActiveTab('rentals'),
                },
                {
                  label: 'Open Repairs',
                  value: repairs.filter((r) => r.status !== 'Completed' && r.status !== 'Calibrated & Tested').length,
                  icon: Wrench,
                  onClick: () => setActiveTab('repairs'),
                },
                {
                  label: 'Lifetime Spend',
                  value: `₹${orders
                    .reduce((sum, o) => sum + (o.totalAmount ?? o.total ?? 0), 0)
                    .toLocaleString('en-IN')}`,
                  icon: ShieldCheck,
                  onClick: () => setActiveTab('orders'),
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={card.onClick}
                    className="text-left bg-white rounded-3xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-sm transition-all"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-xl font-black text-slate-900">{card.value}</div>
                    <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                      {card.label}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { href: '/shop', label: 'Browse Catalog', desc: 'Buy or rent equipment', icon: Package },
                { href: '/shop?type=rental', label: 'Rent Equipment', desc: 'Beds, oxygen, ventilators', icon: Sparkles },
                { href: '/repair', label: 'Book a Repair', desc: 'Doorstep biomedical service', icon: Wrench },
              ].map((a, i) => {
                const Icon = a.icon;
                return (
                  <Link
                    key={i}
                    href={a.href}
                    className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-sm transition-all flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-slate-900 text-teal-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{a.label}</div>
                      <div className="text-[11px] text-slate-500">{a.desc}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 ml-auto" />
                  </Link>
                );
              })}
            </div>

            {/* Recent orders preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600" /> Recent Activity
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500 mb-3">No orders yet — your recent purchases and rentals appear here.</p>
                  <Link href="/shop" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {orders.slice(0, 4).map((order) => (
                    <div key={order.id} className="flex items-center justify-between py-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">Order #{order.orderNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            {new Date(order.createdAt).toLocaleDateString()} • {order.items.length} item(s)
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            order.status === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : order.status === 'Out for Delivery'
                              ? 'bg-sky-50 text-sky-800 border border-sky-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="font-bold text-slate-900">
                          ₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 1: Orders */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-1">No equipment orders yet</h3>
                <p className="text-xs text-slate-500 mb-4">You haven&apos;t placed any sales or rental orders.</p>
                <Link href="/shop" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">
                  Browse Catalog
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-teal-800 uppercase">
                        Order #{order.orderNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Placed on {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          order.status === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : order.status === 'Out for Delivery'
                            ? 'bg-sky-50 text-sky-800 border border-sky-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        ₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-3">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between text-xs gap-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            {item.productImage && (
                              <Image
                                src={item.productImage}
                                alt={item.productName}
                                fill
                                className="object-cover"
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{item.productName}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.orderType === 'rent' ? `Rental: ${item.rentalDuration}` : 'Purchase'} × {item.quantity}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-bold text-slate-900">₹{item.totalPrice.toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">
                      Payment: <strong>{order.paymentMethod}</strong> ({order.paymentStatus})
                    </span>
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/account/orders/${order.id}/invoice`}
                        className="font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </Link>
                      <Link
                        href={`/order-success/${order.id}`}
                        className="font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                      >
                        Track Order <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Active Rentals */}
        {activeTab === 'rentals' && (
          <div className="space-y-4">
            {rentals.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <Sparkles className="w-12 h-12 text-teal-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-1">No active equipment rentals</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Rent hospital beds, oxygen concentrators, or ventilators with 100% free maintenance.
                </p>
                <Link
                  href="/shop?type=rental"
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
                >
                  Explore Rental Fleet
                </Link>
              </div>
            ) : (
              rentals.map((rental) => (
                <div
                  key={rental.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-teal-800 uppercase">
                        Rental Agreement #{rental.rentalId}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Tenure: {rental.startDate} to <strong className="text-slate-900">{rental.endDate}</strong>
                      </div>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                        rental.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : rental.status === 'Upcoming'
                          ? 'bg-sky-50 text-sky-800 border border-sky-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {rental.status}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-16 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        {rental.productImage && (
                          <Image
                            src={rental.productImage}
                            alt={rental.productName}
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{rental.productName}</h4>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Monthly Fee: <strong className="text-teal-800">₹{rental.monthlyAmount.toLocaleString('en-IN')}</strong> • Security Deposit: ₹{rental.securityDeposit.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Rental Action Controls */}
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setExtendingRental(rental)}
                        className="py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition-colors"
                      >
                        Extend Rental
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestReturn(rental.id)}
                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                      >
                        Request Return Pickup
                      </button>
                    </div>
                  </div>

                  {rental.renewalHistory && rental.renewalHistory.length > 0 && (
                    <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600">
                      <strong>Renewal History:</strong> Extended {rental.renewalHistory.length} time(s). Latest
                      extension on {rental.renewalHistory[rental.renewalHistory.length - 1].extendedAt}.
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2.5: Repairs & Servicing */}
        {activeTab === 'repairs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Biomedical Equipment Repairs</h3>
                <p className="text-xs text-slate-500">Track technician visits, calibration logs, and service invoices</p>
              </div>
              <Link
                href="/repair"
                className="py-2 px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Book New Repair
              </Link>
            </div>

            {repairs.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-1">No repair requests logged</h3>
                <p className="text-xs text-slate-500 mb-4">You have not booked any equipment calibration or overhaul tickets.</p>
                <Link href="/repair" className="px-4 py-2 bg-teal-800 text-white rounded-xl text-xs font-bold">
                  Book Doorstep Inspection
                </Link>
              </div>
            ) : (
              repairs.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-teal-800 uppercase">
                          Ticket #{ticket.ticketNumber}
                        </span>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            ticket.priority.includes('Critical')
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : ticket.priority.includes('Urgent')
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {ticket.priority}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Logged on {new Date(ticket.createdAt).toLocaleDateString()} • {ticket.serviceType}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          ticket.status === 'Completed' || ticket.status === 'Calibrated & Tested'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : ticket.status === 'In Diagnostic' || ticket.status === 'In Repair'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : ticket.status === 'Technician Assigned'
                            ? 'bg-teal-50 text-teal-800 border border-teal-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Equipment
                      </div>
                      <div className="font-bold text-slate-900">{ticket.equipmentType}</div>
                      <div className="text-slate-500">{ticket.brand} {ticket.modelOrSerial && `• ${ticket.modelOrSerial}`}</div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Assigned Engineer
                      </div>
                      <div className="font-bold text-teal-800">
                        {ticket.assignedTechnician || 'Dispatching Technician...'}
                      </div>
                      <div className="text-slate-500">{ticket.city} Home Visit</div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Service Cost
                      </div>
                      <div className="font-bold text-slate-900">
                        {ticket.finalCost
                          ? `₹${ticket.finalCost.toLocaleString('en-IN')}`
                          : ticket.estimatedCost
                          ? `₹${ticket.estimatedCost.toLocaleString('en-IN')} (Estimated)`
                          : 'Inspection Scheduled'}
                      </div>
                      {ticket.repairPaymentStatus === 'Paid' ? (
                        <div className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                        </div>
                      ) : (
                        <div className="text-slate-500">6-Month Warranty Included</div>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <span className="font-bold text-slate-700">Reported Problem: </span>
                    <span className="text-slate-600">{ticket.issueDescription}</span>
                  </div>

                  {ticket.diagnosticNotes && (
                    <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 text-xs text-teal-900">
                      <span className="font-bold">Biomedical Engineer Notes: </span>
                      <span>{ticket.diagnosticNotes}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                    {ticket.repairPaymentStatus === 'Link Sent' && ticket.paymentLinkUrl && (
                      <a
                        href={ticket.paymentLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                      >
                        Pay{ticket.paymentAmount ? ` ₹${ticket.paymentAmount.toLocaleString('en-IN')}` : ''} now
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Link
                      href={`/repair?tab=track&ticket=${ticket.ticketNumber}`}
                      className="text-xs font-bold text-teal-800 hover:text-teal-900 flex items-center gap-1"
                    >
                      Track Live Calibration Progress <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Personal Profile */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-xl shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">Patient &amp; Primary Caregiver Details</h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                />
              </div>
              <button
                type="submit"
                className="py-2.5 px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
              >
                Save Changes
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Saved Addresses */}
        {activeTab === 'addresses' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(customerProfile?.addresses || [
              {
                id: '1',
                fullName: name,
                phone: phone,
                addressLine1: 'Flat 402, Golden Palms Residency',
                addressLine2: 'Outer Ring Road, Bellandur',
                city: 'Bangalore',
                state: 'Karnataka',
                postalCode: '560103',
                landmark: 'Near Sakra World Hospital',
                isDefault: true,
              },
            ]).map((addr, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-600 space-y-2 shadow-xs"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-bold text-slate-900">{addr.fullName}</span>
                  {addr.isDefault && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800">
                      Primary Delivery Address
                    </span>
                  )}
                </div>
                <p className="leading-relaxed">
                  {addr.addressLine1}
                  {addr.addressLine2 && <><br />{addr.addressLine2}</>}
                  <br />
                  {addr.landmark && `${addr.landmark}, `}
                  {addr.city}, {addr.state} - {addr.postalCode}
                  <br />
                  Phone: {addr.phone}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Rental Extension Modal */}
        {extendingRental && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Extend Equipment Rental
              </h3>
              <p className="text-xs text-slate-600">
                Extending for <strong>{extendingRental.productName}</strong>. Ongoing monthly rate is{' '}
                <strong>₹{extendingRental.monthlyAmount.toLocaleString('en-IN')}/mo</strong>.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Extension Period:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMonthsToAdd(m)}
                      className={`p-3 rounded-xl text-xs font-bold border text-center transition-all ${
                        monthsToAdd === m
                          ? 'bg-teal-50 border-teal-600 text-teal-900 ring-2 ring-teal-600/20'
                          : 'bg-white border-slate-200 text-slate-700'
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

              <div className="p-3 bg-slate-50 rounded-xl text-xs flex justify-between font-bold text-slate-900">
                <span>Additional Amount:</span>
                <span>₹{(extendingRental.monthlyAmount * monthsToAdd).toLocaleString('en-IN')}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExtendingRental(null)}
                  className="py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExtension}
                  className="py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                >
                  Confirm &amp; Extend
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
