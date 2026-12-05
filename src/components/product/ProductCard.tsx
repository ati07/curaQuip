'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Eye, ShoppingCart, Star, CheckCircle, ShieldCheck, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useSettings } from '@/context/SettingsContext';
import { logWaClick } from '@/lib/analytics';
import QuickViewModal from './QuickViewModal';

interface ProductCardProps {
  product: Product;
  featuredBadge?: string;
}

export default function ProductCard({ product, featuredBadge }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { settings } = useSettings();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [erroredImgIds, setErroredImgIds] = useState<Set<string>>(new Set());
  const CARD_FALLBACK = 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80';

  const inWish = isInWishlist(product.id);
  const hasPurchase = product.purchase?.enabled;
  const hasRental = product.rental?.enabled;

  // Build ordered image list with primary first, fallback if empty
  const displayImages: { id: string; url: string; alt: string; isPrimary: boolean }[] = (() => {
    const imgs = product.images.filter((img) => img.url);
    if (imgs.length === 0) {
      return [{ id: 'fallback', url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80', alt: product.name, isPrimary: true }];
    }
    const pidx = imgs.findIndex((img) => img.isPrimary);
    return pidx > 0 ? [imgs[pidx], ...imgs.slice(0, pidx), ...imgs.slice(pidx + 1)] : imgs;
  })();
  const totalImages = displayImages.length;

  const prevImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((i) => (i - 1 + totalImages) % totalImages);
  };
  const nextImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((i) => (i + 1) % totalImages);
  };

  useEffect(() => {
    if (totalImages <= 1 || isPaused) return;
    const timer = setInterval(() => setImgIndex((i) => (i + 1) % totalImages), 3000);
    return () => clearInterval(timer);
  }, [totalImages, isPaused]);

  return (
    <>
      <div
        id={`product-card-${product.id}`}
        className="group relative flex flex-col bg-white rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-xl hover:shadow-teal-900/5 transition-[border-color,box-shadow] duration-300 overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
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
          {(settings?.showStockBadge ?? true) && product.inventory.quantity <= product.inventory.lowStockThreshold && product.inventory.quantity > 0 && (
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

        {/* Product Image Carousel */}
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`} className="block relative aspect-4/3 bg-slate-100 overflow-hidden">
          {/* All images stacked; fade between them */}
          {displayImages.map((img, i) => (
            <div
              key={img.id}
              className={`absolute inset-0 transition-opacity duration-300 ${i === imgIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              <Image
                src={erroredImgIds.has(img.id) ? CARD_FALLBACK : img.url}
                alt={img.alt || product.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover"
                referrerPolicy="no-referrer"
                onError={() => setErroredImgIds((prev) => { const s = new Set(prev); s.add(img.id); return s; })}
              />
            </div>
          ))}

          {/* Prev / Next arrows — visible on card hover, only when >1 image */}
          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={prevImg}
                aria-label="Previous image"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextImg}
                aria-label="Next image"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Dot indicators */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1">
                {displayImages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setImgIndex(i); }}
                    aria-label={`Go to image ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-200 ${i === imgIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/90'}`}
                  />
                ))}
              </div>
            </>
          )}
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
          {product.reviewsCount > 0 && (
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
          )}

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

          {/* Primary CTAs */}
          <div className="grid grid-cols-2 gap-2">
            {hasRental ? (
              <Link
                id={`rent-btn-${product.id}`}
                href={`/product/${product.slug}`}
                aria-label={`Rent ${product.name}`}
                className="py-2 px-2.5 rounded-xl text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors flex items-center justify-center gap-1"
              >
                Rent Now
              </Link>
            ) : (
              <Link
                href={`/product/${product.slug}`}
                aria-label={`View details for ${product.name}`}
                className="py-2 px-2.5 rounded-xl text-xs font-medium border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 transition-colors flex items-center justify-center text-center"
              >
                View Details
              </Link>
            )}

            {hasPurchase ? (
              <button
                id={`buy-btn-${product.id}`}
                type="button"
                onClick={() => addToCart(product, 'buy', undefined, 1, 'product_card')}
                aria-label={`Add ${product.name} to cart`}
                className="py-2 px-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors flex items-center justify-center gap-1 shadow-sm"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add to Cart
              </button>
            ) : (
              <Link
                href={`/product/${product.slug}`}
                aria-label={`View details for ${product.name}`}
                className="py-2 px-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white text-center transition-colors flex items-center justify-center"
              >
                View Details
              </Link>
            )}
          </div>

          {/* WhatsApp enquiry strip */}
          <a
            href={`https://wa.me/917977336546?text=${encodeURIComponent(`Hi Zimedcare, I need help with ${product.name}. Can you assist me?`)}`}
            target="_blank"
            rel="nofollow noopener noreferrer"
            onClick={(e) => { e.stopPropagation(); logWaClick(`product_card — ${product.name}`); }}
            className="mt-2 w-full py-1.5 rounded-xl bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Enquiry
          </a>
        </div>
      </div>

      {isQuickViewOpen && (
        <QuickViewModal product={product} isOpen={isQuickViewOpen} onClose={() => setIsQuickViewOpen(false)} />
      )}
    </>
  );
}
