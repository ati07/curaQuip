'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Star, CheckCircle2, ShieldCheck, Heart, ShoppingCart, ArrowRight } from 'lucide-react';
import { Product, RentalDuration } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';

interface QuickViewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [orderType, setOrderType] = useState<'buy' | 'rent'>(
    product.rental.enabled ? 'rent' : 'buy'
  );
  const [selectedDuration, setSelectedDuration] = useState<RentalDuration>('monthly');
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  if (!isOpen) return null;

  const currentImage = product.images[activeImageIdx] || product.images[0];
  const inWish = isInWishlist(product.id);

  const durationOptions: { key: RentalDuration; label: string; price?: number }[] = (
    [
      { key: 'daily' as const, label: 'Daily', price: product.rental.daily },
      { key: 'weekly' as const, label: 'Weekly', price: product.rental.weekly },
      { key: 'monthly' as const, label: 'Monthly', price: product.rental.monthly },
      { key: 'threeMonths' as const, label: '3 Months', price: product.rental.threeMonths },
      { key: 'sixMonths' as const, label: '6 Months', price: product.rental.sixMonths },
      { key: 'yearly' as const, label: '1 Year', price: product.rental.yearly },
    ] as { key: RentalDuration; label: string; price?: number }[]
  ).filter((d) => d.price !== undefined);

  const currentPrice =
    orderType === 'buy'
      ? product.purchase.salePrice
      : product.rental[selectedDuration] || product.rental.monthly || 0;

  const handleAddToCart = () => {
    addToCart(product, orderType, orderType === 'rent' ? selectedDuration : undefined, quantity, 'quick_view');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
      <div
        id="quickview-modal-content"
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col md:flex-row"
      >
        {/* Close button */}
        <button
          id="quickview-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 shadow-md border border-slate-200 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Gallery Section */}
        <div className="md:w-1/2 bg-slate-100 p-6 flex flex-col items-center justify-center relative">
          <div className="relative w-full aspect-4/3 rounded-2xl overflow-hidden bg-white shadow-inner mb-4">
            <Image
              src={currentImage?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80'}
              alt={currentImage?.alt || product.name}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-2 max-w-full overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`relative w-16 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                    activeImageIdx === i ? 'border-teal-600 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <Image src={img.url} alt={img.alt || product.name} fill className="object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center gap-3 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1 text-teal-800">
              <ShieldCheck className="w-4 h-4 text-teal-600" /> Biomedical Tested
            </span>
            <span>•</span>
            <span>SKU: {product.sku}</span>
          </div>
        </div>

        {/* Info & Options Section */}
        <div className="md:w-1/2 p-6 md:p-8 flex flex-col overflow-y-auto">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
              {product.brand}
            </span>
            <span className="text-xs text-slate-500">{product.subCategory}</span>
          </div>

          <h2 className="text-xl font-semibold text-slate-900 leading-snug mb-2">{product.name}</h2>

          <div className="flex items-center gap-2 mb-4 text-sm">
            <div className="flex items-center text-amber-500">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="ml-1 font-bold text-slate-800">{product.rating.toFixed(1)}</span>
            </div>
            <span className="text-slate-500">({product.reviewsCount} reviews)</span>
            <span className="text-emerald-700 font-medium text-xs ml-auto flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> In Stock ({product.inventory.quantity} units)
            </span>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed">{product.shortDescription}</p>

          {/* Buy vs Rent Switcher */}
          {product.purchase.enabled && product.rental.enabled && (
            <div className="bg-slate-100 p-1.5 rounded-xl flex gap-1 mb-5">
              <button
                type="button"
                onClick={() => setOrderType('rent')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  orderType === 'rent'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rent Equipment
              </button>
              <button
                type="button"
                onClick={() => setOrderType('buy')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  orderType === 'buy'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Outright Purchase
              </button>
            </div>
          )}

          {/* Rental Duration Options */}
          {orderType === 'rent' && durationOptions.length > 0 && (
            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Select Rental Duration:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {durationOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedDuration(opt.key)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold border text-center transition-all ${
                      selectedDuration === opt.key
                        ? 'border-teal-600 bg-teal-50 text-teal-800 ring-2 ring-teal-600/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>{opt.label}</div>
                    <div className="text-[11px] font-bold text-slate-900 mt-0.5">₹{opt.price?.toLocaleString('en-IN')}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dynamic Price Display */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-6 flex items-baseline justify-between">
            <div>
              <span className="text-xs text-slate-500 font-medium block">
                {orderType === 'rent' ? `Rental Fee (${selectedDuration})` : 'Purchase Price'}
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black text-slate-900">
                  ₹{currentPrice.toLocaleString('en-IN')}
                </span>
                {orderType === 'buy' && product.purchase.mrp > product.purchase.salePrice && (
                  <span className="text-sm text-slate-500 line-through">
                    ₹{product.purchase.mrp.toLocaleString('en-IN')}
                  </span>
                )}
                {orderType === 'rent' && <span className="text-xs text-slate-500">/duration</span>}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center border border-slate-300 rounded-xl bg-white shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-1 text-slate-600 hover:bg-slate-100 font-bold"
              >
                -
              </button>
              <span className="px-3 py-1 text-sm font-bold text-slate-900">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3 py-1 text-slate-600 hover:bg-slate-100 font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-auto flex items-center gap-3">
            <button
              id="quickview-wishlist-toggle"
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`p-3 rounded-2xl border transition-colors shadow-sm ${
                inWish
                  ? 'bg-rose-50 text-rose-600 border-rose-200'
                  : 'bg-white text-slate-600 hover:text-rose-600 border-slate-200'
              }`}
              aria-label="Wishlist toggle"
            >
              <Heart className={`w-5 h-5 ${inWish ? 'fill-rose-600' : ''}`} />
            </button>

            <button
              id="quickview-add-cart-btn"
              type="button"
              onClick={handleAddToCart}
              className="flex-1 py-3 px-5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart • ₹{(currentPrice * quantity).toLocaleString('en-IN')}
            </button>
          </div>

          <div className="mt-4 text-center">
            <Link
              href={`/product/${product.slug}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              View Full Medical Specifications &amp; Reviews <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
