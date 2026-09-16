'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useCart } from '@/context/CartContext';
import { RentalDuration } from '@/types';
import {
  Trash2,
  ArrowRight,
  ShieldCheck,
  Truck,
  Sparkles,
  ShoppingBag,
  Tag,
  ArrowLeft,
  CheckCircle2,
  Clock,
  PhoneCall,
} from 'lucide-react';

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    subtotal,
    deliveryFee,
    tax,
    discount,
    total,
    couponCode,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [inputCoupon, setInputCoupon] = useState('');

  const handleCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCoupon.trim()) {
      applyCoupon(inputCoupon.trim());
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <Link href="/" className="hover:text-teal-700">Home</Link>
          <span>/</span>
          <span className="font-semibold text-slate-900">Your Medical Equipment Cart</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-8 flex items-center gap-3">
          <ShoppingBag className="w-7 h-7 text-teal-700" />
          Shopping &amp; Rental Cart ({cart.length} items)
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Your cart is currently empty</h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Explore our hospital beds, oxygen therapy equipment, and patient care aids available for sale and rental.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20"
            >
              Browse Equipment Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Selected Equipment
                  </span>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Clear All
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {cart.map((item) => {
                    const primaryImg = item.product.images.find((i) => i.isPrimary) || item.product.images[0];
                    return (
                      <div
                        key={item.id}
                        id={`cart-row-${item.id}`}
                        className="py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                      >
                        {/* Thumbnail */}
                        <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100">
                          <Image
                            src={primaryImg?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=400&q=80'}
                            alt={item.product.name}
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-extrabold text-teal-800 uppercase">
                              {item.product.brand}
                            </span>
                            <span
                              className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                                item.orderType === 'rent'
                                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
                                  : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {item.orderType === 'rent' ? `Rental: ${item.rentalDuration}` : 'Outright Purchase'}
                            </span>
                          </div>

                          <Link
                            href={`/product/${item.product.slug}`}
                            className="font-bold text-xs sm:text-sm text-slate-900 hover:text-teal-700 line-clamp-1"
                          >
                            {item.product.name}
                          </Link>

                          <div className="text-xs text-slate-500 mt-1">
                            Unit Price: <span className="font-bold text-slate-800">₹{item.unitPrice.toLocaleString('en-IN')}</span>
                            {item.orderType === 'rent' && ` per ${item.rentalDuration}`}
                          </div>
                        </div>

                        {/* Quantity & Total */}
                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                          {/* Quantity control */}
                          <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                            >
                              -
                            </button>
                            <span className="px-3 py-1 text-xs font-bold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                            >
                              +
                            </button>
                          </div>

                          {/* Line total */}
                          <div className="text-right min-w-[90px]">
                            <div className="text-sm font-black text-slate-900">
                              ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                            </div>
                          </div>

                          {/* Remove */}
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="text-slate-400 hover:text-rose-600 p-1.5 transition-colors"
                            title="Remove from cart"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Continue Shopping Link */}
              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
                >
                  <ArrowLeft className="w-4 h-4" /> Continue Shopping Equipment
                </Link>
              </div>
            </div>

            {/* Order Summary Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
                  Order &amp; Rental Summary
                </h3>

                {/* Breakdown */}
                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Equipment Subtotal:</span>
                    <span className="font-bold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Applied Coupon Discount:</span>
                      <span>-₹{discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Doorstep Setup &amp; Assembly:</span>
                    <span className="font-bold text-slate-900">
                      {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Estimated GST (12%):</span>
                    <span className="font-bold text-slate-900">₹{tax.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-200">
                    <span>Total Payable:</span>
                    <span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Coupon Code Section */}
                <div className="pt-3 border-t border-slate-100">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold">{appliedCoupon.code} applied</span>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-xs text-rose-600 hover:underline font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleCouponSubmit} className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Coupon code (e.g. ZIME500)"
                          value={inputCoupon}
                          onChange={(e) => setInputCoupon(e.target.value)}
                          className="flex-1 px-3 py-2 text-xs uppercase rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-mono"
                        />
                        <button
                          type="submit"
                          className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Try <strong>ZIME500</strong> for ₹500 off orders over ₹4,000.
                      </div>
                    </form>
                  )}
                </div>

                {/* Checkout CTA */}
                <div className="pt-2">
                  <Link
                    href="/checkout"
                    id="cart-proceed-checkout-btn"
                    className="w-full py-3.5 px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs sm:text-sm text-center transition-all flex items-center justify-center gap-2 shadow-lg shadow-teal-600/25"
                  >
                    Proceed to Patient Checkout <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Trust Card */}
              <div className="bg-slate-100/80 rounded-2xl p-5 border border-slate-200 space-y-3 text-xs text-slate-700">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  Zimedcare Patient Assurance
                </div>
                <div className="space-y-2 text-[11px] text-slate-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Free on-site demonstration by biomedical engineer</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Hospital-grade virucidal disinfection with sealed accessories</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>24/7 Clinical Hotline support for equipment questions</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
