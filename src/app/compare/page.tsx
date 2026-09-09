'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useCompare } from '@/context/CompareContext';
import { useCart } from '@/context/CartContext';
import {
  Scale,
  Trash2,
  ShoppingCart,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  Check,
  X as XIcon,
} from 'lucide-react';

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/" className="hover:text-teal-700">Home</Link>
              <span>/</span>
              <span className="font-semibold text-slate-900">Equipment Comparison</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Scale className="w-6 h-6 text-teal-700" />
              Compare Medical Equipment ({compareList.length}/4)
            </h1>
          </div>

          {compareList.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors self-start sm:self-auto border border-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Comparison Table
            </button>
          )}
        </div>

        {compareList.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-12 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
              <Scale className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">No items in your comparison table</h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              You can compare up to 4 hospital beds, oxygen concentrators, or mobility aids side-by-side to choose the
              exact clinical fit.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20"
            >
              Browse Equipment Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-x-auto shadow-xs">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="p-5 text-xs font-bold uppercase tracking-wider text-slate-400 w-1/5 bg-slate-50">
                    Feature / Attribute
                  </th>
                  {compareList.map((product) => (
                    <th key={product.id} className="p-5 text-left align-top w-1/4">
                      <div className="flex flex-col h-full justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-2">
                            <span className="text-[10px] font-extrabold text-teal-800 uppercase">
                              {product.brand}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCompare(product.id)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                              title="Remove from comparison"
                            >
                              <XIcon className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 mb-3">
                            <Image
                              src={product.images[0]?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=400&q=80'}
                              alt={product.name}
                              fill
                              className="object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>

                          <Link
                            href={`/product/${product.slug}`}
                            className="text-xs sm:text-sm font-bold text-slate-900 hover:text-teal-700 line-clamp-2 mb-2"
                          >
                            {product.name}
                          </Link>

                          <div className="flex items-center text-amber-500 text-xs gap-1 mb-3">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span className="font-bold text-slate-800">{product.rating.toFixed(1)}</span>
                            <span className="text-slate-400">({product.reviewsCount})</span>
                          </div>
                        </div>

                        {/* Quick CTA */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          {product.rental.enabled && (
                            <button
                              type="button"
                              onClick={() => addToCart(product, 'rent', 'monthly', 1)}
                              className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors"
                            >
                              Rent from ₹{(product.rental.monthly || 2000).toLocaleString('en-IN')}/mo
                            </button>
                          )}
                          {product.purchase.enabled && (
                            <button
                              type="button"
                              onClick={() => addToCart(product, 'buy', undefined, 1)}
                              className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
                            >
                              Buy for ₹{product.purchase.salePrice.toLocaleString('en-IN')}
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-xs">
                {/* Acquisition Type */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Availability Mode</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">
                      {p.purchase.enabled && p.rental.enabled ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                          Rent &amp; Buy
                        </span>
                      ) : p.rental.enabled ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-sky-50 text-sky-800">
                          Rental Only
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-800">
                          Purchase Only
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Purchase Price */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Purchase Price</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 font-bold text-slate-900">
                      {p.purchase.enabled ? `₹${p.purchase.salePrice.toLocaleString('en-IN')}` : 'Not for sale'}
                    </td>
                  ))}
                </tr>

                {/* Monthly Rental */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Monthly Rental</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 font-bold text-teal-800">
                      {p.rental.enabled
                        ? `₹${(p.rental.monthly || 2500).toLocaleString('en-IN')}/mo`
                        : 'Rental unavailable'}
                    </td>
                  ))}
                </tr>

                {/* Daily Rental */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Daily Rental</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 text-slate-600">
                      {p.rental.daily ? `₹${p.rental.daily.toLocaleString('en-IN')}/day` : '—'}
                    </td>
                  ))}
                </tr>

                {/* Security Deposit */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Security Deposit</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 text-slate-600">
                      {p.rental.securityDeposit
                        ? `₹${p.rental.securityDeposit.toLocaleString('en-IN')} (Refundable)`
                        : '—'}
                    </td>
                  ))}
                </tr>

                {/* Category & Subcategory */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Medical Class</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 text-slate-800 font-medium">
                      {p.subCategory || 'Clinical Equipment'}
                    </td>
                  ))}
                </tr>

                {/* Warranty */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Warranty / Maintenance</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4 text-slate-800">
                      {p.warranty || 'Free Ongoing Maintenance During Rental'}
                    </td>
                  ))}
                </tr>

                {/* Specifications Map */}
                {['Weight Capacity', 'Power Requirement', 'Dimensions', 'Weight', 'Oxygen Purity', 'Battery Backup'].map(
                  (specKey) => (
                    <tr key={specKey}>
                      <td className="p-4 font-bold text-slate-700 bg-slate-50">{specKey}</td>
                      {compareList.map((p) => {
                        let val: string | undefined;
                        if (Array.isArray(p.specifications)) {
                          val = p.specifications.find(
                            (s) => s.name.toLowerCase() === specKey.toLowerCase()
                          )?.value;
                        } else if (p.specifications) {
                          const specs = p.specifications as unknown as Record<string, string>;
                          val = specs[specKey] || specs[specKey.toLowerCase()];
                        }
                        return (
                          <td key={p.id} className="p-4 text-slate-800">
                            {val ? String(val) : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  )
                )}

                {/* Quality & Sanitization */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50">Sanitization Standard</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Check className="w-4 h-4" /> 7-Stage ISO 13485
                      </span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
