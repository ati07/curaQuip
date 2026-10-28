'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import ProductMediaViewer from '@/components/product/ProductMediaViewer';
import Spinner from '@/components/ui/Spinner';
import { Product, RentalDuration, ProductReview } from '@/types';
import { ProductService } from '@/services';
import { getProductMedia } from '@/lib/media';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import {
  Star,
  ShieldCheck,
  Truck,
  Heart,
  ShoppingCart,
  CheckCircle2,
  CalendarCheck,
  Wrench,
  HelpCircle,
  FileText,
  AlertCircle,
  Clock,
  Sparkles,
  MapPin,
  Play,
  Box,
  Download,
} from 'lucide-react';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/** Human-readable file size, e.g. "2.4 MB". */
function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function ProductPage({ params }: ProductPageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const { addToCart, setIsCartDrawerOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Gallery
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Purchase vs Rental Mode
  const [orderType, setOrderType] = useState<'buy' | 'rent'>('rent');
  const [selectedDuration, setSelectedDuration] = useState<RentalDuration>('monthly');
  const [quantity, setQuantity] = useState(1);

  // Delivery estimation
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<string | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'description' | 'specs' | 'features' | 'rental' | 'delivery' | 'warranty' | 'instructions' | 'reviews'
  >('description');

  // Review submission
  const [reviewsList, setReviewsList] = useState<ProductReview[]>([]);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const prod = await ProductService.getBySlug(slug);
      setProduct(prod);

      if (prod) {
        setOrderType(prod.rental.enabled ? 'rent' : 'buy');
        setReviewsList(prod.reviews || []);
        const allProds = await ProductService.getAll();
        const related = allProds
          .filter((p) => p.categoryId === prod.categoryId && p.id !== prod.id)
          .slice(0, 4);
        setRelatedProducts(related);
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto px-4 py-12 w-full">
          <div className="flex items-center justify-center gap-2 text-slate-500 mb-8">
            <Spinner className="w-5 h-5" />
            <span className="text-xs font-semibold tracking-wide">Loading product…</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="aspect-4/3 rounded-3xl bg-slate-200 animate-pulse" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-4 w-1/2 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-24 w-full rounded-2xl bg-slate-200 animate-pulse" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Product Not Found</h1>
          <p className="text-xs text-slate-500 mb-6">
            The equipment model you are searching for is unavailable or discontinued.
          </p>
          <Link
            href="/shop"
            className="px-5 py-2.5 rounded-xl bg-teal-600 text-white font-bold text-xs"
          >
            Explore Catalog
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const mediaItems = getProductMedia(product);
  const currentMedia = mediaItems[activeImageIdx] || mediaItems[0];
  const productDocuments = product.documents ?? [];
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

  const currentUnitPrice =
    orderType === 'buy'
      ? product.purchase.salePrice
      : product.rental[selectedDuration] || product.rental.monthly || 0;

  const currentTotal = currentUnitPrice * quantity;

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincode || pincode.length !== 6) {
      setPincodeStatus('Please enter a valid 6-digit postal code.');
      return;
    }
    // Realistic simulation: Metro codes get 2-4 hours, others standard
    const isExpress = ['560', '110', '400', '600', '500', '700'].some((prefix) =>
      pincode.startsWith(prefix)
    );
    if (isExpress) {
      setPincodeStatus('⚡ Available for 2 to 4-hour Express Biomedical Delivery & Setup.');
    } else {
      setPincodeStatus('✓ Delivery available within 24 hours via regional medical fleet.');
    }
  };

  const handleAddCart = () => {
    addToCart(product, orderType, orderType === 'rent' ? selectedDuration : undefined, quantity);
  };

  const handleDirectCheckout = () => {
    addToCart(product, orderType, orderType === 'rent' ? selectedDuration : undefined, quantity);
    router.push('/checkout');
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!isAuthenticated) {
      router.push(`/auth/signin?redirect=/product/${slug}`);
      return;
    }
    if (!newReviewComment.trim()) return;

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: newReviewRating, comment: newReviewComment.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not submit your review.', 'error');
        return;
      }
      // API returns the persisted review (author set server-side from the session).
      setReviewsList([data as ProductReview, ...reviewsList]);
      setNewReviewComment('');
      showToast('Thank you! Your review has been published.', 'success');
    } catch {
      showToast('Network error — please try again.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images.map((img) => img.url),
    description: product.shortDescription || product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brand },
    aggregateRating:
      product.rating > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: product.rating,
            reviewCount: Math.max(1, reviewsList.length),
          }
        : undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: (orderType === 'buy'
        ? product.purchase.salePrice
        : product.rental[selectedDuration] || product.rental.monthly || product.purchase.salePrice
      ).toString(),
      availability:
        product.inventory.quantity > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6 truncate">
          <Link href="/" className="hover:text-teal-700">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-teal-700">Catalog</Link>
          <span>/</span>
          <span className="text-teal-800 font-semibold">{product.brand}</span>
          <span>/</span>
          <span className="text-slate-900 font-bold truncate">{product.name}</span>
        </div>

        {/* Top Product Section: Gallery & Purchasing Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-16">
          {/* Left Column: Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            {/* Main Stage */}
            <div className="relative aspect-4/3 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-sm">
              <ProductMediaViewer media={currentMedia} productName={product.name} />

              {/* Quality & Stock badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-1.5 pointer-events-none">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-teal-800 backdrop-blur-md shadow-xs border border-teal-100">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Biomedical Tested
                </span>
                {product.inventory.quantity > 0 ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> In Stock ({product.inventory.quantity} units)
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    Dispatched on Demand
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail Strip */}
            {mediaItems.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {mediaItems.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`relative w-20 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 bg-white ${
                      activeImageIdx === i ? 'border-teal-600 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {m.type === 'image' ? (
                      <Image src={m.url} alt={m.alt} fill className="object-cover" referrerPolicy="no-referrer" />
                    ) : m.type === 'video' ? (
                      <>
                        <video src={m.url} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload="metadata" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <Play className="w-4 h-4 text-white" />
                        </span>
                      </>
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-100 text-slate-500">
                        <Box className="w-5 h-5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Quality & Sterilization Checklist Box */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Zimedcare Quality &amp; Sterilization Checklist
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>7-Stage Disinfection</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Free Biomedical Demo</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Factory Sealed Consumables</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Instant Swap Guarantee</span>
                </div>
              </div>
            </div>

            {/* Downloadable Documents */}
            {productDocuments.length > 0 && (
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                  <FileText className="w-4 h-4 text-teal-600" />
                  Brochures &amp; Documents
                </div>
                <div className="space-y-2">
                  {productDocuments.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="group flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition-colors"
                    >
                      <FileText className="w-5 h-5 text-teal-600 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-slate-800 group-hover:text-teal-800">
                          {doc.name}
                        </div>
                        {doc.size ? (
                          <span className="text-[10px] text-slate-500">{formatBytes(doc.size)}</span>
                        ) : null}
                      </div>
                      <Download className="w-4 h-4 text-slate-400 group-hover:text-teal-600 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Buying & Rental Options Console */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-extrabold text-xs uppercase tracking-wider text-teal-800">
                  {product.brand}
                </span>
                <span className="text-xs text-slate-400">SKU: {product.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug mb-3">
                {product.name}
              </h1>

              {/* Rating & Reviews */}
              <div className="flex items-center gap-2 text-xs mb-4">
                <div className="flex items-center text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="ml-1 font-bold text-slate-900">{product.rating.toFixed(1)}</span>
                </div>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600 font-medium">({reviewsList.length} verified patient reviews)</span>
                <span className="text-slate-400">•</span>
                <span className="text-teal-700 font-semibold">{product.subCategory}</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            {/* Buy vs Rent Switcher */}
            {product.purchase.enabled && product.rental.enabled && (
              <div className="p-1.5 rounded-2xl bg-slate-200/80 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setOrderType('rent')}
                  className={`py-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    orderType === 'rent'
                      ? 'bg-white text-teal-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Rent Equipment
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('buy')}
                  className={`py-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    orderType === 'buy'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  Outright Purchase
                </button>
              </div>
            )}

            {/* RENTAL OPTIONS CONSOLE */}
            {orderType === 'rent' && (
              <div className="p-5 sm:p-6 rounded-2xl bg-teal-50/50 border border-teal-200/70 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Select Rental Duration:
                  </label>
                  <span className="text-[11px] text-teal-800 font-medium">
                    Min. duration: {product.rental.minimumPeriodDays || 7} days
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {durationOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSelectedDuration(opt.key)}
                      className={`p-3 rounded-xl text-xs font-semibold border text-center transition-all ${
                        selectedDuration === opt.key
                          ? 'bg-white border-teal-600 text-teal-900 ring-2 ring-teal-600/20 shadow-xs'
                          : 'bg-white/60 border-slate-200 text-slate-700 hover:bg-white'
                      }`}
                    >
                      <div className="font-bold">{opt.label}</div>
                      <div className="text-xs font-black text-slate-950 mt-1">
                        ₹{opt.price?.toLocaleString('en-IN')}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Rental Security Deposit & Benefits note */}
                <div className="pt-3 border-t border-teal-100 text-[11px] text-slate-600 space-y-1.5">
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>Refundable Security Deposit:</span>
                    <span>₹{(product.rental.securityDeposit || 4000).toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-slate-500">
                    * 100% refundable upon return after functional inspection. Zero maintenance fees during the rental
                    period.
                  </p>
                </div>
              </div>
            )}

            {/* PURCHASE OPTIONS CONSOLE */}
            {orderType === 'buy' && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Purchase Price:
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-slate-900">
                      ₹{product.purchase.salePrice.toLocaleString('en-IN')}
                    </span>
                    {product.purchase.mrp > product.purchase.salePrice && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{product.purchase.mrp.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>
                {product.purchase.mrp > product.purchase.salePrice && (
                  <div className="text-right">
                    <span className="inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      You Save ₹{(product.purchase.mrp - product.purchase.salePrice).toLocaleString('en-IN')} (
                      {Math.round(
                        ((product.purchase.mrp - product.purchase.salePrice) / product.purchase.mrp) * 100
                      )}
                      % OFF)
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Includes {product.warranty || '1 Year Manufacturer Warranty'} &amp; Free Doorstep Installation</span>
                </div>
              </div>
            )}

            {/* Quantity and Price Row */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
              <div>
                <span className="text-xs text-slate-500 block">Total Due ({orderType === 'rent' ? selectedDuration : 'buy'}):</span>
                <span className="text-2xl font-black text-slate-900">
                  ₹{currentTotal.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
                >
                  -
                </button>
                <span className="px-3 py-1.5 text-xs font-bold text-slate-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                id="product-add-cart-btn"
                type="button"
                onClick={handleAddCart}
                className="py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900 font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Cart
              </button>

              <button
                id="product-direct-checkout-btn"
                type="button"
                onClick={handleDirectCheckout}
                className="py-3.5 px-5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-md shadow-teal-600/20"
              >
                <CalendarCheck className="w-4 h-4" />
                {orderType === 'rent' ? 'Rent Immediately' : 'Buy Now'}
              </button>
            </div>

            {/* Wishlist Quick Link */}
            <div className="flex items-center pt-2 border-t border-slate-200 text-xs text-slate-600">
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`flex items-center gap-1.5 font-medium transition-colors ${
                  inWish ? 'text-rose-600 font-bold' : 'hover:text-rose-600'
                }`}
              >
                <Heart className={`w-4 h-4 ${inWish ? 'fill-rose-600' : ''}`} />
                {inWish ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>

            {/* Delivery Pincode Checker */}
            <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
                <Truck className="w-4 h-4 text-teal-700" />
                <span>Check Express Delivery &amp; Setup in Your Area</span>
              </div>
              <form onSubmit={handlePincodeCheck} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit Pincode (e.g. 560034)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-hidden focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
                >
                  Verify
                </button>
              </form>
              {pincodeStatus && (
                <div className="mt-2 text-xs font-semibold text-teal-900 animate-in fade-in">
                  {pincodeStatus}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabbed Medical Specifications & Details Section */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs mb-16">
          {/* Tabs Bar */}
          <div className="flex border-b border-slate-200 overflow-x-auto bg-slate-50/70">
            {(
              [
                { key: 'description', label: 'Description' },
                { key: 'specs', label: 'Medical Specifications' },
                { key: 'features', label: 'Clinical Features' },
                ...(product.rental.enabled ? [{ key: 'rental', label: 'Rental Info' }] : []),
                { key: 'delivery', label: 'Delivery & Setup' },
                { key: 'warranty', label: 'Warranty & Support' },
                { key: 'instructions', label: 'Usage & Safety' },
                { key: 'reviews', label: `Reviews (${reviewsList.length})` },
              ] as { key: typeof activeTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`py-4 px-6 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors border-b-2 ${
                  activeTab === tab.key
                    ? 'border-teal-600 text-teal-800 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6 sm:p-8">
            {/* Description Tab */}
            {activeTab === 'description' && (
              <div className="space-y-6 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">Product Overview</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {product.description || product.shortDescription}
                </p>
                {product.features.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Highlights</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {product.features.slice(0, 6).map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Specs Tab */}
            {activeTab === 'specs' && (
              <div className="space-y-6">
                <h3 className="text-base font-bold text-slate-900">Technical &amp; Biomedical Specifications</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                  {Array.isArray(product.specifications)
                    ? product.specifications.map((spec) => (
                        <div
                          key={spec.id || spec.name}
                          className="flex items-center justify-between py-2 border-b border-slate-100 text-xs"
                        >
                          <span className="font-semibold text-slate-500">{spec.name}:</span>
                          <span className="font-bold text-slate-900">{spec.value}</span>
                        </div>
                      ))
                    : Object.entries(product.specifications || {}).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between py-2 border-b border-slate-100 text-xs"
                        >
                          <span className="font-semibold text-slate-500">{key}:</span>
                          <span className="font-bold text-slate-900">{String(val)}</span>
                        </div>
                      ))}
                  <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                    <span className="font-semibold text-slate-500">Sterilization Standard:</span>
                    <span className="font-bold text-teal-800">ISO 13485:2016 Compliant</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                    <span className="font-semibold text-slate-500">Manufacturer Warranty:</span>
                    <span className="font-bold text-slate-900">{product.warranty || '1 Year Standard'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Features Tab */}
            {activeTab === 'features' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900">Key Clinical Features</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {product.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span className="text-xs font-medium text-slate-800">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rental Info Tab */}
            {activeTab === 'rental' && (
              <div className="space-y-6 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">Rental Terms &amp; Pricing</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {durationOptions.map((opt) => (
                    <div key={opt.key} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{opt.label}</div>
                      <div className="text-lg font-black text-slate-900 mt-1">₹{opt.price?.toLocaleString('en-IN')}</div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-teal-50/60 border border-teal-100">
                    <span className="font-semibold text-slate-600">Refundable Security Deposit</span>
                    <span className="font-bold text-teal-900">
                      ₹{(product.rental.securityDeposit || 4000).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-teal-50/60 border border-teal-100">
                    <span className="font-semibold text-slate-600">Minimum Rental Period</span>
                    <span className="font-bold text-teal-900">{product.rental.minimumPeriodDays || 7} days</span>
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {[
                    'Security deposit is 100% refundable after functional inspection on return.',
                    'Free maintenance, servicing, and instant device swap during the rental period.',
                    'Free doorstep delivery, installation, and a biomedical demo included.',
                    'Extend or return anytime from your account dashboard — no lock-in beyond minimum period.',
                  ].map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Delivery Info Tab */}
            {activeTab === 'delivery' && (
              <div className="space-y-6 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">Delivery, Installation &amp; Setup</h3>

                {/* This product's actual delivery terms (from admin) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-teal-700">
                      <Clock className="w-4 h-4" /> Estimated Delivery
                    </div>
                    <div className="text-sm font-black text-slate-900">
                      {product.delivery?.estimatedDays || 'Contact us for timeline'}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-teal-700">
                      <Truck className="w-4 h-4" /> Delivery Charge
                    </div>
                    <div className="text-sm font-black text-slate-900">
                      {!product.delivery || product.delivery.fee === 0
                        ? 'Free delivery'
                        : `₹${product.delivery.fee.toLocaleString('en-IN')}`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { icon: Truck, title: 'Express Metro Delivery', desc: '2–4 hour delivery & setup across major metro cities.' },
                    { icon: MapPin, title: 'Pan-India Fleet', desc: 'Standard delivery within 24 hours via regional medical fleet.' },
                    { icon: Wrench, title: 'Free Installation', desc: 'Certified biomedical engineer installs and demos the unit.' },
                  ].map((c, i) => {
                    const Icon = c.icon;
                    return (
                      <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <Icon className="w-5 h-5 text-teal-600" />
                        <div className="text-xs font-bold text-slate-900">{c.title}</div>
                        <div className="text-[11px] text-slate-500 leading-relaxed">{c.desc}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-100 text-xs text-slate-600 flex items-start gap-2">
                  <Clock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <span>
                    Enter your pincode in the purchasing panel above to check the exact delivery window for your area.
                    Same-day dispatch on all in-stock units ordered before 6 PM.
                  </span>
                </div>
              </div>
            )}

            {/* Warranty & Support Tab */}
            {activeTab === 'warranty' && (
              <div className="space-y-6 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">Warranty &amp; After-Sales Support</h3>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-teal-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {product.warranty || '1 Year Manufacturer Warranty'}
                    </div>
                    <div className="text-[11px] text-slate-500">Covers manufacturing defects and functional faults.</div>
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  {[
                    'ISO 13485:2016 compliant devices with 7-stage disinfection before every dispatch.',
                    'Doorstep repair and calibration service — book anytime from the Repairs section.',
                    '24/7 biomedical helpline at +91 7977336546 for troubleshooting and alarms.',
                    'Genuine spare parts and factory-sealed consumables only.',
                  ].map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/repair"
                  className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" /> Book a Service Request
                </Link>
              </div>
            )}

            {/* Instructions Tab */}
            {activeTab === 'instructions' && (
              <div className="space-y-4 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">Home Use &amp; Caregiver Guidelines</h3>
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    Doctor Prescription Notice:
                  </div>
                  <p>
                    Ensure pressure settings, oxygen flow rate (LPM), or bed articulation angles match the treating
                    physician&apos;s written orders.
                  </p>
                </div>

                {/* Product-specific usage instructions (from admin) */}
                {product.usageInstructions?.trim() && (
                  <div className="space-y-2 pt-2">
                    <h4 className="text-sm font-bold text-slate-900">Usage Instructions</h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {product.usageInstructions}
                    </p>
                  </div>
                )}

                {/* Product-specific safety information (from admin) */}
                {product.safetyInformation?.trim() && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                    <h4 className="text-sm font-bold text-rose-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-rose-700" />
                      Safety Information
                    </h4>
                    <p className="text-xs sm:text-sm text-rose-900/90 leading-relaxed whitespace-pre-line">
                      {product.safetyInformation}
                    </p>
                  </div>
                )}

                {/* Generic fallback when the product has no custom usage/safety text */}
                {!product.usageInstructions?.trim() && !product.safetyInformation?.trim() && (
                  <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed pt-2">
                    <p>
                      1. <strong>Installation &amp; Grounding:</strong> Ensure the unit is plugged into a grounded wall
                      socket with continuous power or connected to an uninterrupted UPS backup system.
                    </p>
                    <p>
                      2. <strong>Cleaning &amp; Care:</strong> Wipe external surfaces daily with non-abrasive antiseptic
                      wipes. Never submerge motor housings or electrical controls in liquid.
                    </p>
                    <p>
                      3. <strong>24/7 Helpline:</strong> If any alarm activates or if you have questions regarding
                      operation, dial <strong>+91 7977336546</strong> immediately for live biomedical troubleshooting.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === 'reviews' && (
              <div className="space-y-8">
                {/* Reviews Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <div className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <span>{product.rating.toFixed(1)}</span>
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Based on {reviewsList.length} verified patient &amp; hospital reviews
                    </p>
                  </div>
                </div>

                {/* Review Items */}
                <div className="space-y-4">
                  {reviewsList.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{rev.author || rev.userName || 'Anonymous'}</span>
                          {(rev.verifiedBuyer || rev.verifiedPurchase) && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.2 rounded">
                              <CheckCircle2 className="w-3 h-3" /> Verified Patient
                            </span>
                          )}
                        </div>
                        <span className="text-slate-400 text-[11px]">{rev.date}</span>
                      </div>

                      <div className="flex text-amber-400">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>

                {/* Write Review Form */}
                <div className="pt-6 border-t border-slate-200 max-w-xl">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">Leave a Review</h4>
                  {isAuthenticated ? (
                    <form onSubmit={handleAddReview} className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Posting as
                          </label>
                          <div className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 truncate">
                            {user?.name || user?.email}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
                          <select
                            value={newReviewRating}
                            onChange={(e) => setNewReviewRating(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 font-semibold text-slate-800"
                          >
                            <option value={5}>5 Stars - Excellent</option>
                            <option value={4}>4 Stars - Very Good</option>
                            <option value={3}>3 Stars - Average</option>
                            <option value={2}>2 Stars - Poor</option>
                            <option value={1}>1 Star - Dissatisfied</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Your Experience</label>
                        <textarea
                          required
                          rows={3}
                          value={newReviewComment}
                          onChange={(e) => setNewReviewComment(e.target.value)}
                          placeholder="Describe delivery, comfort, ease of use..."
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 focus:border-teal-600 outline-hidden"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="py-2 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs transition-colors"
                      >
                        {submittingReview ? 'Submitting…' : 'Submit Review'}
                      </button>
                    </form>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center gap-3">
                      <span>Please sign in to share your experience with this product.</span>
                      <Link
                        href={`/auth/signin?redirect=/product/${slug}`}
                        className="inline-flex justify-center py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors shrink-0"
                      >
                        Sign in to review
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products Carousel */}
        {relatedProducts.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Frequently Viewed Together
              </h2>
              <Link
                href={`/category/${product.categoryId}`}
                className="text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                View Category Catalog →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
