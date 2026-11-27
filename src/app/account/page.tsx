'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Order, RentalRecord, RepairRequest } from '@/types';
import { OrderService, RentalService, RepairService } from '@/services';
import {
  LayoutDashboard,
  Package,
  Sparkles,
  MapPin,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Plus,
  Building2,
  Wrench,
  AlertCircle,
  FileText,
  LogOut,
  ExternalLink,
  User,
} from 'lucide-react';

type Tab = 'overview' | 'orders' | 'rentals' | 'repairs' | 'addresses' | 'profile';

const NAV_ITEMS: { tab: Tab; label: string; icon: React.ElementType }[] = [
  { tab: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { tab: 'orders', label: 'My Orders', icon: Package },
  { tab: 'rentals', label: 'Active Rentals', icon: Sparkles },
  { tab: 'repairs', label: 'Repair Tickets', icon: Wrench },
  { tab: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { tab: 'profile', label: 'My Profile', icon: User },
];

const PAGE_TITLE: Record<Tab, string> = {
  overview: 'Dashboard',
  orders: 'My Orders',
  rentals: 'Active Rentals',
  repairs: 'Repair Tickets',
  addresses: 'Saved Addresses',
  profile: 'My Profile',
};

export default function AccountPage() {
  const { user, customerProfile, isAdmin, logout, resendVerification, updateProfile } = useAuth();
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
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const [extendingRental, setExtendingRental] = useState<RentalRecord | null>(null);
  const [monthsToAdd, setMonthsToAdd] = useState(1);

  // Profile edit form state — synced when user object changes
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [prevUserId, setPrevUserId] = useState(user?.id);
  if (user && prevUserId !== user.id) {
    setPrevUserId(user.id);
    setProfileName(user.name || '');
    setProfileEmail(user.email || '');
    setProfilePhone(user.phone || '');
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: profileName, email: profileEmail, phone: profilePhone });
    showToast('Profile updated successfully!', 'success');
  };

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
    setRentals((prev) => prev.map((r) => (r.id === rentalId ? { ...r, status: 'Returned' } : r)));
  };

  const displayName = user?.name || 'Customer';
  const displayContact = user?.phone || user?.email || '';
  const initials = displayName.charAt(0).toUpperCase();
  const activeRentalCount = rentals.filter((r) => r.status === 'Active' || r.status === 'Upcoming').length;
  const openRepairCount = repairs.filter((r) => r.status !== 'Completed' && r.status !== 'Calibrated & Tested').length;

  const navBadge = (tab: Tab) => {
    if (tab === 'orders') return orders.length;
    if (tab === 'rentals') return activeRentalCount;
    if (tab === 'repairs') return openRepairCount;
    return 0;
  };

  return (
    <div className="min-h-screen flex bg-slate-900 text-slate-100">

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className="w-64 bg-slate-950 border-r border-slate-800 flex-col shrink-0 hidden md:flex h-screen sticky top-0">
        <div className="flex-1 min-h-0 flex flex-col">

          {/* Brand */}
          <div className="p-6 border-b border-slate-800 flex flex-col gap-2">
            <Link href="/" aria-label="Zimedcare — home">
              <Image src="/white-logo.png" alt="Zimedcare" width={242} height={66} className="w-full h-auto" />
            </Link>
            <span className="text-[10px] font-bold uppercase tracking-widest text-teal-400">My Account</span>
          </div>

          {/* Nav */}
          <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.tab;
              const badge = navBadge(item.tab);
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left ${
                    isActive
                      ? 'bg-teal-500/15 text-teal-400 border border-teal-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                  <span className="flex-1">{item.label}</span>
                  {badge > 0 && (
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-teal-500/20 text-teal-300' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}

            {isAdmin && (
              <div className="pt-3 mt-2 border-t border-slate-800">
                <Link
                  href="/admin"
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-teal-400 hover:bg-slate-900 transition-colors"
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  Admin Dashboard
                </Link>
              </div>
            )}
          </nav>
        </div>

        {/* Bottom: user info + actions */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-black text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="truncate min-w-0">
              <div className="text-xs font-bold text-white truncate">{displayName}</div>
              <div className="text-[10px] text-slate-400 truncate">{displayContact}</div>
            </div>
          </div>
          <Link
            href="/"
            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 border border-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Store
          </Link>
          <button
            type="button"
            onClick={() => logout('/auth/signin')}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 border border-rose-500/20 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Area ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top Header */}
        <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <span className="md:hidden font-black text-sm text-teal-400">My Account</span>
            <span className="hidden md:block text-sm font-bold text-slate-200">{PAGE_TITLE[activeTab]}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-800 transition-colors"
            >
              <span>Browse Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => logout('/auth/signin')}
              className="md:hidden w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center border border-rose-500/20"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Nav Scroll */}
        <div className="md:hidden flex overflow-x-auto bg-slate-950 border-b border-slate-800 p-2 gap-1 text-xs">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap ${
                activeTab === item.tab ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Page Content */}
        <main className="flex-1 p-6 lg:p-8 w-full max-w-7xl mx-auto">

          {/* Email verification banner — only for accounts with email */}
          {user?.email && !user.emailVerified && (
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-start gap-2.5 text-amber-200">
                <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold">Please verify your email address</p>
                  <p className="text-amber-300/80">We sent a verification link to {user.email}.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="shrink-0 py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors self-start sm:self-auto"
              >
                {resending ? 'Sending…' : 'Resend email'}
              </button>
            </div>
          )}

          {/* ── Overview ──────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Welcome back, {displayName.split(' ')[0]}
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Here&apos;s an overview of your medical equipment activity.
                </p>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Orders', value: orders.length, icon: Package, tab: 'orders' as Tab },
                  { label: 'Active Rentals', value: activeRentalCount, icon: Sparkles, tab: 'rentals' as Tab },
                  { label: 'Open Repairs', value: openRepairCount, icon: Wrench, tab: 'repairs' as Tab },
                  {
                    label: 'Lifetime Spend',
                    value: `₹${orders.reduce((s, o) => s + (o.totalAmount ?? o.total ?? 0), 0).toLocaleString('en-IN')}`,
                    icon: ShieldCheck,
                    tab: 'orders' as Tab,
                  },
                ].map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveTab(card.tab)}
                      className="text-left bg-slate-950 border border-slate-800 rounded-2xl p-5 hover:border-teal-500/40 transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{card.label}</span>
                        <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-2xl font-black text-white">{card.value}</div>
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
                      className="bg-slate-950 border border-slate-800 rounded-2xl p-5 hover:border-teal-500/40 transition-all flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{a.label}</div>
                        <div className="text-[11px] text-slate-400">{a.desc}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500 ml-auto shrink-0" />
                    </Link>
                  );
                })}
              </div>

              {/* Recent activity */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-teal-400" /> Recent Orders
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="w-10 h-10 text-slate-700 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 mb-3">No orders yet — browse the catalog to get started.</p>
                    <Link
                      href="/shop"
                      className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold transition-colors"
                    >
                      Browse Catalog
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {orders.slice(0, 4).map((order) => (
                      <div key={order.id} className="flex items-center justify-between py-3 text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-white">Order #{order.orderNumber}</div>
                            <div className="text-[11px] text-slate-400">
                              {new Date(order.createdAt).toLocaleDateString()} • {order.items.length} item(s)
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            order.status === 'Delivered'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : order.status === 'Out for Delivery'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {order.status}
                          </span>
                          <span className="font-bold text-white">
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

          {/* ── Orders ──────────────────────────────────────────── */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-white">My Orders</h1>
                <p className="text-xs text-slate-400 mt-1">All your purchase and rental orders</p>
              </div>
              {orders.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-12 text-center">
                  <Package className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-white mb-1">No orders yet</h3>
                  <p className="text-xs text-slate-400 mb-4">Browse the catalog to place your first order.</p>
                  <Link href="/shop" className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold transition-colors">
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-teal-400 uppercase">Order #{order.orderNumber}</div>
                        <div className="text-[11px] text-slate-400">
                          Placed on {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          order.status === 'Delivered'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : order.status === 'Out for Delivery'
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {order.status}
                        </span>
                        <span className="text-xs font-bold text-white">
                          ₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs gap-3">
                          <div className="flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded-xl bg-slate-800 overflow-hidden shrink-0 border border-slate-700">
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
                              <div className="font-bold text-white">{item.productName}</div>
                              <div className="text-[11px] text-slate-400">
                                {item.orderType === 'rent' ? `Rental: ${item.rentalDuration}` : 'Purchase'} × {item.quantity}
                              </div>
                            </div>
                          </div>
                          <div className="font-bold text-white">₹{item.totalPrice.toLocaleString('en-IN')}</div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400">
                        Payment: <strong className="text-slate-200">{order.paymentMethod}</strong>{' '}
                        <span className="text-slate-500">({order.paymentStatus})</span>
                      </span>
                      <div className="flex items-center gap-4">
                        <Link
                          href={`/account/orders/${order.id}/invoice`}
                          className="font-bold text-slate-300 hover:text-white flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice
                        </Link>
                        <Link
                          href={`/order-success/${order.id}`}
                          className="font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1"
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

          {/* ── Rentals ─────────────────────────────────────────── */}
          {activeTab === 'rentals' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-white">Active Rentals</h1>
                <p className="text-xs text-slate-400 mt-1">Your ongoing and upcoming rental agreements</p>
              </div>
              {rentals.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-12 text-center">
                  <Sparkles className="w-12 h-12 text-teal-900 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-white mb-1">No active rentals</h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Rent hospital beds, oxygen concentrators, or ventilators with 100% free maintenance.
                  </p>
                  <Link href="/shop?type=rental" className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold transition-colors">
                    Explore Rental Fleet
                  </Link>
                </div>
              ) : (
                rentals.map((rental) => (
                  <div key={rental.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-teal-400 uppercase">
                          Rental Agreement #{rental.rentalId}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Tenure: {rental.startDate} to{' '}
                          <strong className="text-slate-200">{rental.endDate}</strong>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                        rental.status === 'Active'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : rental.status === 'Upcoming'
                          ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {rental.status}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="relative w-16 h-14 rounded-xl bg-slate-800 overflow-hidden shrink-0 border border-slate-700">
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
                          <h4 className="font-bold text-sm text-white">{rental.productName}</h4>
                          <div className="text-xs text-slate-400 mt-0.5">
                            Monthly:{' '}
                            <strong className="text-teal-400">
                              ₹{rental.monthlyAmount.toLocaleString('en-IN')}
                            </strong>{' '}
                            • Deposit:{' '}
                            <span className="text-slate-300">₹{rental.securityDeposit.toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => setExtendingRental(rental)}
                          className="py-2 px-3 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/20 text-xs font-bold transition-colors"
                        >
                          Extend Rental
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestReturn(rental.id)}
                          className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors border border-slate-700"
                        >
                          Request Return
                        </button>
                      </div>
                    </div>

                    {rental.renewalHistory && rental.renewalHistory.length > 0 && (
                      <div className="p-3 bg-slate-800/60 rounded-xl text-[11px] text-slate-400 border border-slate-700/40">
                        <strong className="text-slate-300">Renewal History:</strong> Extended{' '}
                        {rental.renewalHistory.length} time(s). Latest on{' '}
                        {rental.renewalHistory[rental.renewalHistory.length - 1].extendedAt}.
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── Repairs ─────────────────────────────────────────── */}
          {activeTab === 'repairs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-black text-white">Repair Tickets</h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Track technician visits, calibration logs, and service invoices
                  </p>
                </div>
                <Link
                  href="/repair"
                  className="py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Book Repair
                </Link>
              </div>

              {repairs.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-12 text-center">
                  <Wrench className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-white mb-1">No repair tickets</h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Book a doorstep biomedical inspection or calibration.
                  </p>
                  <Link href="/repair" className="px-4 py-2 bg-teal-500 text-slate-950 rounded-xl text-xs font-bold">
                    Book Doorstep Inspection
                  </Link>
                </div>
              ) : (
                repairs.map((ticket) => (
                  <div key={ticket.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-teal-400 uppercase">
                            Ticket #{ticket.ticketNumber}
                          </span>
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            ticket.priority.includes('Critical')
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : ticket.priority.includes('Urgent')
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Logged {new Date(ticket.createdAt).toLocaleDateString()} • {ticket.serviceType}
                        </div>
                      </div>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                        ticket.status === 'Completed' || ticket.status === 'Calibrated & Tested'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : ticket.status === 'In Diagnostic' || ticket.status === 'In Repair'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : ticket.status === 'Technician Assigned'
                          ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {ticket.status}
                      </span>
                    </div>

                    {/* Progress stepper */}
                    {ticket.status !== 'Cancelled' && (
                      <div className="overflow-x-auto pb-1">
                        <div className="grid grid-cols-6 gap-1 min-w-[420px] text-center">
                          {(['Requested', 'Technician Assigned', 'In Diagnostic', 'In Repair', 'Calibrated & Tested', 'Completed'] as const).map((step, idx) => {
                            const steps = ['Requested', 'Technician Assigned', 'In Diagnostic', 'In Repair', 'Calibrated & Tested', 'Completed'];
                            const currentIdx = ticket.status === 'Awaiting Approval' ? 2 : steps.indexOf(ticket.status);
                            const isDone = idx < currentIdx;
                            const isCurrent = idx === currentIdx;
                            return (
                              <div key={step} className="flex flex-col items-center gap-1.5">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] flex-shrink-0 ${
                                  isCurrent
                                    ? 'bg-teal-500 text-slate-950 ring-4 ring-teal-500/20'
                                    : isDone
                                    ? 'bg-teal-500/20 text-teal-400'
                                    : 'bg-slate-800 text-slate-600'
                                }`}>
                                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                                </div>
                                <span className={`text-[9px] font-semibold leading-tight ${
                                  isCurrent ? 'text-teal-400' : isDone ? 'text-slate-400' : 'text-slate-600'
                                }`}>
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-800/60 rounded-xl space-y-1 border border-slate-700/40">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Equipment</div>
                        <div className="font-bold text-white">{ticket.equipmentType}</div>
                        <div className="text-slate-400">
                          {ticket.brand}{ticket.modelOrSerial ? ` • ${ticket.modelOrSerial}` : ''}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-800/60 rounded-xl space-y-1 border border-slate-700/40">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Assigned Engineer
                        </div>
                        <div className={`font-bold ${ticket.assignedTechnician ? 'text-teal-400' : 'text-slate-300'}`}>
                          {ticket.assignedTechnician || 'Dispatching Technician…'}
                        </div>
                        <div className="text-slate-400">{ticket.city} Home Visit</div>
                      </div>
                      <div className="p-3 bg-slate-800/60 rounded-xl space-y-1 border border-slate-700/40">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Service Cost</div>
                        <div className="font-bold text-white">
                          {ticket.finalCost
                            ? `₹${ticket.finalCost.toLocaleString('en-IN')}`
                            : ticket.estimatedCost
                            ? `₹${ticket.estimatedCost.toLocaleString('en-IN')} (Est.)`
                            : 'Inspection Scheduled'}
                        </div>
                        {ticket.repairPaymentStatus === 'Paid' ? (
                          <div className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                          </div>
                        ) : (
                          <div className="text-slate-400">6-Month Warranty</div>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/40 text-xs">
                      <span className="font-bold text-slate-300">Reported Problem: </span>
                      <span className="text-slate-400">{ticket.issueDescription}</span>
                    </div>

                    {ticket.diagnosticNotes && (
                      <div className="p-3 rounded-xl bg-teal-500/5 border border-teal-500/20 text-xs text-teal-300">
                        <span className="font-bold">Engineer Notes: </span>
                        <span>{ticket.diagnosticNotes}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                      {ticket.repairPaymentStatus === 'Link Sent' && ticket.paymentLinkUrl && (
                        <a
                          href={ticket.paymentLinkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-1.5"
                        >
                          Pay{ticket.paymentAmount ? ` ₹${ticket.paymentAmount.toLocaleString('en-IN')}` : ''} now
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <Link
                        href={`/repair/track?ticket=${ticket.ticketNumber}`}
                        className="text-xs font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1"
                      >
                        Track Live Progress <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── Addresses ───────────────────────────────────────── */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-white">Saved Addresses</h1>
                <p className="text-xs text-slate-400 mt-1">Delivery and service locations on file</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(customerProfile?.addresses?.length
                  ? customerProfile.addresses
                  : [
                      {
                        id: '1',
                        fullName: user?.name || 'Customer',
                        phone: user?.phone || '',
                        addressLine1: 'Flat 402, Golden Palms Residency',
                        addressLine2: 'Outer Ring Road, Bellandur',
                        city: 'Bangalore',
                        state: 'Karnataka',
                        postalCode: '560103',
                        landmark: 'Near Sakra World Hospital',
                        isDefault: true,
                      },
                    ]
                ).map((addr, i) => (
                  <div key={i} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs text-slate-400 space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <span className="font-bold text-white">{addr.fullName}</span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed">
                      {addr.addressLine1}
                      {addr.addressLine2 && <><br />{addr.addressLine2}</>}
                      <br />
                      {addr.landmark && `${addr.landmark}, `}
                      {addr.city}, {addr.state} - {addr.postalCode}
                      {addr.phone && <><br />Phone: {addr.phone}</>}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Profile ─────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h1 className="text-2xl font-black text-white">My Profile</h1>
                <p className="text-xs text-slate-400 mt-1">Update your name, email and contact details</p>
              </div>

              {/* Avatar card */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-teal-600 text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-lg shadow-teal-900/40">
                  {(profileName || displayName).charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-base font-black text-white">{profileName || displayName}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{profilePhone || profileEmail || 'No contact on file'}</div>
                  {user?.emailVerified && (
                    <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      <CheckCircle2 className="w-3 h-3" /> Email verified
                    </span>
                  )}
                </div>
              </div>

              {/* Edit form */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6">
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Full Name <span className="text-rose-400">*</span></label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-900 border border-slate-700 focus:border-teal-500 focus:outline-none text-white placeholder-slate-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Email Address
                      <span className="ml-1.5 text-slate-500 font-normal">(optional)</span>
                    </label>
                    <input
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-900 border border-slate-700 focus:border-teal-500 focus:outline-none text-white placeholder-slate-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Mobile Number</label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-900 border border-slate-700 focus:border-teal-500 focus:outline-none text-white placeholder-slate-500 transition-colors"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="py-2.5 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ── Rental Extension Modal ───────────────────────────────── */}
      {extendingRental && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Extend Equipment Rental</h3>
            <p className="text-xs text-slate-400">
              Extending{' '}
              <strong className="text-white">{extendingRental.productName}</strong>. Monthly rate:{' '}
              <strong className="text-teal-400">
                ₹{extendingRental.monthlyAmount.toLocaleString('en-IN')}/mo
              </strong>.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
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
                        ? 'bg-teal-500/10 border-teal-500 text-teal-300 ring-2 ring-teal-500/20'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div>+{m} Month{m > 1 ? 's' : ''}</div>
                    <div className="text-[11px] text-slate-400 font-normal mt-0.5">
                      ₹{(extendingRental.monthlyAmount * m).toLocaleString('en-IN')}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-800 rounded-xl text-xs flex justify-between border border-slate-700">
              <span className="text-slate-300 font-semibold">Additional Amount:</span>
              <span className="font-black text-white">
                ₹{(extendingRental.monthlyAmount * monthsToAdd).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExtendingRental(null)}
                className="py-2.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExtension}
                className="py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
              >
                Confirm &amp; Extend
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
