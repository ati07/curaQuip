'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Order } from '@/types';
import { OrderService } from '@/services';
import {
  CheckCircle2,
  Printer,
  ArrowRight,
  Truck,
  PhoneCall,
  CalendarCheck,
  ShieldCheck,
  Clock,
  Layers,
} from 'lucide-react';

interface OrderSuccessPageProps {
  params: Promise<{ orderId: string }>;
}

export default function OrderSuccessPage({ params }: OrderSuccessPageProps) {
  const { orderId } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const o = await OrderService.getById(orderId);
      setOrder(o);
      setLoading(false);
    }
    load();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-16 w-full">
          <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Order Not Found</h1>
          <p className="text-xs text-slate-500 mb-6">
            We could not locate this order in our medical systems database.
          </p>
          <Link href="/" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">
            Return Home
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-12 w-full">
        {/* Success Banner */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            Order Confirmed &amp; Dispatched for Sterilization
          </span>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">
            Thank you, {order.customerName.split(' ')[0]}!
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-4">
            Your order <strong>{order.orderNumber}</strong> has been logged. Our biomedical delivery van is
            being prepped with your sanitized equipment.
          </p>

          <div className="inline-flex items-center gap-4 text-xs font-semibold text-slate-700 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <span>Payment: <strong className="text-teal-800">{order.paymentMethod}</strong> ({order.paymentStatus})</span>
            <span>•</span>
            <span>Total: <strong className="text-slate-900">₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}</strong></span>
          </div>
        </div>

        {/* Delivery Status & Tracking Timeline */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-8">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Truck className="w-5 h-5 text-teal-700" />
            Live Delivery &amp; Setup Progress
          </h2>

          <div className="space-y-4">
            {[
              {
                status: 'Order Confirmed',
                desc: 'Payment authorized and biomedical requisition created.',
                time: new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                done: true,
              },
              {
                status: '7-Stage Hospital Sterilization',
                desc: 'Equipment being virucidally sanitized and pressure-calibrated.',
                time: 'In Progress',
                done: true,
              },
              {
                status: 'Biomedical Technician Dispatch',
                desc: 'Technician on route with sealed consumables and battery backup.',
                time: 'Expected within 2 hours',
                done: false,
              },
              {
                status: 'Doorstep Assembly & Demo',
                desc: 'Complete bedside assembly and caregiver training.',
                time: 'Pending Delivery',
                done: false,
              },
            ].map((step, idx) => (
              <div key={idx} className="flex items-start gap-3.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    step.done ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>{step.status}</span>
                    <span className="text-[11px] text-teal-800 font-medium">{step.time}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ordered Equipment List */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-8 space-y-4">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Equipment Details
          </h2>

          <div className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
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
                <div className="font-bold text-slate-900">
                  ₹{item.totalPrice.toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-between text-sm font-black text-slate-900">
            <span>Total Paid</span>
            <span>₹{(order.totalAmount ?? order.total).toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Delivery Address & Helpline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-600">
            <h3 className="font-bold text-slate-900 mb-2">Delivery Destination:</h3>
            <p className="leading-relaxed">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.addressLine1}
              <br />
              {order.shippingAddress.landmark && `${order.shippingAddress.landmark}, `}
              {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.postalCode}
              <br />
              Phone: {order.shippingAddress.phone}
            </p>
          </div>

          <div className="bg-teal-950 text-teal-100 rounded-2xl border border-teal-800 p-5 text-xs space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-teal-400" />
              24/7 Biomedical Support
            </h3>
            <p className="text-[11px] leading-relaxed text-teal-200/90">
              For immediate delivery updates or patient room setup modifications, quote reference{' '}
              <strong>{order.orderNumber}</strong> to our dispatch coordinator at <strong>+91 7977336546</strong>.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print Receipt
          </button>
          <Link
            href="/account/orders"
            className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Layers className="w-4 h-4" /> View in Account Portal
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
