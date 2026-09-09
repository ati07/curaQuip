'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Eye, ShoppingCart, Star, CheckCircle, ShieldCheck } from 'lucide-react';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCompare } from '@/context/CompareContext';
import QuickViewModal from './QuickViewModal';

interface ProductCardProps {
  product: Product;
  featuredBadge?: string;
}

export default function ProductCard({ product, featuredBadge }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCompare, isInCompare } = useCompare();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0];
  const inWish = isInWishlist(product.id);
  const inComp = isInCompare(product.id);

  const hasPurchase = product.purchase?.enabled;
  const hasRental = product.rental?.enabled;

  return (
    <>
      <div
        id={`product-card-${product.id}`}
        className="group relative flex flex-col bg-white rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-xl hover:shadow-teal-900/5 transition-all duration-300 overflow-hidden"
      >
        {/* Badges */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
          {featuredBadge && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500 text-white shadow-sm">
              {featuredBadge}
            </span>
          )}
          {hasRental && hasPurchase && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200">
              <ShieldCheck className="w-3 h-3 text-teal-600" />
              Buy &amp; Rent
            </span>
          )}
          {hasRental && !hasPurchase && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-50 text-sky-800 border border-sky-200">
              Rental Only
            </span>
          )}
          {product.inventory.quantity <= product.inventory.lowStockThreshold && product.inventory.quantity > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
              Low Stock ({product.inventory.quantity})
            </span>
          )}
        </div>

        {/* Wishlist & Quick action buttons */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
          <button
            id={`wishlist-btn-${product.id}`}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product);
            }}
            className={`p-2 rounded-full shadow-md transition-colors backdrop-blur-md ${
              inWish
                ? 'bg-rose-50 text-rose-600 border border-rose-200'
                : 'bg-white/90 text-slate-600 hover:text-rose-600 hover:bg-white border border-slate-200'
            }`}
            aria-label={inWish ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart className={`w-4 h-4 ${inWish ? 'fill-rose-600' : ''}`} />
          </button>
          <button
            id={`quickview-btn-${product.id}`}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsQuickViewOpen(true);
            }}
            className="p-2 rounded-full bg-white/90 text-slate-600 hover:text-teal-700 hover:bg-white shadow-md border border-slate-200 transition-colors backdrop-blur-md"
            aria-label="Quick preview"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Product Image */}
        <Link href={`/product/${product.slug}`} className="block relative aspect-4/3 bg-slate-100 overflow-hidden">
          <Image
            src={primaryImage?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80'}
            alt={primaryImage?.alt || product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        </Link>

        {/* Content */}
        <div className="flex flex-col flex-1 p-4 sm:p-5">
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold text-teal-800 uppercase tracking-wider">{product.brand}</span>
            <span className="text-slate-500 truncate max-w-[120px]">{product.subCategory || 'Medical Care'}</span>
          </div>

          {/* Title */}
          <Link
            href={`/product/${product.slug}`}
            className="font-medium text-slate-900 line-clamp-2 text-sm sm:text-base hover:text-teal-700 transition-colors mb-2 min-h-[44px]"
          >
            {product.name}
          </Link>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-3 text-xs">
            <div className="flex items-center text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="ml-1 font-semibold text-slate-700">{product.rating.toFixed(1)}</span>
            </div>
            <span className="text-slate-500">({product.reviewsCount} reviews)</span>
            <span className="inline-flex items-center text-emerald-700 font-medium ml-auto text-[11px] gap-0.5">
              <CheckCircle className="w-3 h-3 text-emerald-600" /> Verified
            </span>
          </div>

          {/* Pricing Block */}
          <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-1 mb-4">
            {hasPurchase && (
              <div className="flex items-baseline justify-between text-xs sm:text-sm">
                <span className="text-slate-500 font-medium">Buy:</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold text-slate-900 text-base">
                    ₹{product.purchase.salePrice.toLocaleString('en-IN')}
                  </span>
                  {product.purchase.mrp > product.purchase.salePrice && (
                    <span className="text-xs text-slate-500 line-through">
                      ₹{product.purchase.mrp.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            )}

            {hasRental && (
              <div className="flex items-baseline justify-between text-xs sm:text-sm">
                <span className="text-teal-700 font-medium">Rent from:</span>
                <div className="flex items-baseline">
                  <span className="font-bold text-teal-800 text-base">
                    ₹{(product.rental.monthly || product.rental.daily || 1500).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-slate-500 ml-0.5">/month</span>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
            {hasRental ? (
              <button
                id={`rent-btn-${product.id}`}
                type="button"
                onClick={() => addToCart(product, 'rent', 'monthly', 1)}
                className="w-full py-2 px-2.5 rounded-xl text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors flex items-center justify-center gap-1"
              >
                Rent Now
              </button>
            ) : (
              <button
                id={`compare-btn-${product.id}`}
                type="button"
                onClick={() => addToCompare(product)}
                className={`w-full py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors ${
                  inComp ? 'bg-indigo-50 text-indigo-700 border-indigo-300' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {inComp ? 'In Compare' : 'Compare'}
              </button>
            )}

            {hasPurchase ? (
              <button
                id={`buy-btn-${product.id}`}
                type="button"
                onClick={() => addToCart(product, 'buy', undefined, 1)}
                className="w-full py-2 px-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors flex items-center justify-center gap-1 shadow-sm"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add to Cart
              </button>
            ) : (
              <Link
                href={`/product/${product.slug}`}
                className="w-full py-2 px-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white text-center transition-colors flex items-center justify-center"
              >
                View Details
              </Link>
            )}
          </div>
        </div>
      </div>

      {isQuickViewOpen && (
        <QuickViewModal product={product} isOpen={isQuickViewOpen} onClose={() => setIsQuickViewOpen(false)} />
      )}
    </>
  );
}
