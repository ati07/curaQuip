'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { Product, Category, BlogPost, FAQItem, Banner } from '@/types';
import { ProductService, CategoryService, BlogService, CMSService } from '@/services';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  CheckCircle2,
  CalendarCheck,
  Wrench,
  Clock,
  Sparkles,
  PhoneCall,
  Star,
  Quote,
  Layers,
  HeartHandshake,
  Activity,
  BedDouble,
  Accessibility,
  Wind,
  HeartPulse,
} from 'lucide-react';

/** Placeholder card shown in the category grid while data loads. */
function CategoryCardSkeleton() {
  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
      <div className="aspect-square w-full rounded-xl bg-slate-200 animate-pulse mb-3" />
      <div className="h-3.5 w-3/4 mx-auto rounded bg-slate-200 animate-pulse mb-1.5" />
      <div className="h-2.5 w-1/2 mx-auto rounded bg-slate-100 animate-pulse" />
    </div>
  );
}

/** Placeholder card shown in product grids while data loads. */
function ProductCardSkeleton() {
  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="aspect-4/3 w-full bg-slate-200 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-1/3 rounded bg-slate-100 animate-pulse" />
        <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
        <div className="h-4 w-1/2 rounded bg-slate-200 animate-pulse" />
        <div className="h-9 w-full rounded-xl bg-slate-100 animate-pulse mt-2" />
      </div>
    </div>
  );
}

/** Placeholder card shown in the blog/guides grid while data loads. */
function BlogCardSkeleton() {
  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="aspect-16/10 w-full bg-slate-200 animate-pulse" />
      <div className="p-5 space-y-3">
        <div className="h-2.5 w-2/5 rounded bg-slate-100 animate-pulse" />
        <div className="h-4 w-5/6 rounded bg-slate-200 animate-pulse" />
        <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
        <div className="h-3 w-3/4 rounded bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
}

/**
 * Standard action buttons shown on any banner that hasn't configured its own.
 * Kept in sync with `defaultCtas()` in the admin banners form.
 */
const DEFAULT_BANNER_CTAS = [
  { text: 'Book Repair', url: '/repair' },
  { text: 'Rent Equipment', url: '/shop?type=rental' },
  { text: 'Buy Equipment', url: '/shop?type=buy' },
];

/**
 * Hero driven by the dashboard-managed homepage banners (`/admin/banners`).
 * Renders the active banner's badge/heading/description/CTA/image and rotates
 * through multiple banners with clickable dots. When no active banners exist,
 * HomePage falls back to the static hero instead.
 */
function BannerHero({
  banners,
  index,
  onSelect,
}: {
  banners: Banner[];
  index: number;
  onSelect: (i: number) => void;
}) {
  const active = index % banners.length;
  const banner = banners[active] ?? banners[0];

  // Every banner shows the standard action buttons by default; only banners
  // with their own configured `ctas` override this set.
  const ctas = banner.ctas && banner.ctas.length > 0 ? banner.ctas : DEFAULT_BANNER_CTAS;

  // Position-based styling mirrors the original 3-button hero look.
  const ctaClassFor = (i: number) =>
    i === 0
      ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-xl shadow-teal-500/20'
      : i === 1
        ? 'bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700'
        : 'bg-teal-950/80 hover:bg-teal-900 text-teal-200 border border-teal-700/60';

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Banner messaging & CTA */}
        <div className="lg:col-span-7 space-y-6">
          {banner.badge && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold backdrop-blur-md">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>{banner.badge}</span>
            </div>
          )}

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            {banner.heading}
          </h1>

          {banner.description && (
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              {banner.description}
            </p>
          )}

          {ctas.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              {ctas.slice(0, 3).map((cta, i) => (
                <Link
                  key={`${cta.url}-${i}`}
                  href={cta.url || '#'}
                  className={`py-3.5 px-6 rounded-2xl font-bold text-sm text-center transition-all flex items-center justify-center gap-2 ${ctaClassFor(i)}`}
                >
                  {cta.text}
                  {i === 0 && <ArrowRight className="w-4 h-4" />}
                </Link>
              ))}
            </div>
          )}

          {/* Trust Key Points (brand-level reassurance, shown under every banner) */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Zero Maintenance Liability</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Sterilized Sealed Units</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Flexible Monthly Plans</span>
            </div>
          </div>
        </div>

        {/* Right Column: Banner Visual */}
        <div className="lg:col-span-5 relative">
          <div className="relative rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-900/80 shadow-2xl shadow-teal-950/40">
            <div className="relative aspect-4/3 sm:aspect-16/10">
              <Image
                src={banner.desktopImage}
                alt={banner.heading}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover hidden sm:block"
                referrerPolicy="no-referrer"
              />
              <Image
                src={banner.mobileImage || banner.desktopImage}
                alt={banner.heading}
                fill
                priority
                sizes="100vw"
                className="object-cover sm:hidden"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </div>

      {/* Carousel dots (only when more than one active banner) */}
      {banners.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelect(i)}
              aria-label={`Show banner ${i + 1}`}
              aria-current={i === active}
              className={`h-2 rounded-full transition-all ${
                i === active ? 'w-6 bg-teal-400' : 'w-2 bg-slate-600 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [rentalProducts, setRentalProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [cats, prods, rentals, sellers, posts, faqList, bannerList] = await Promise.all([
          CategoryService.getAll(),
          ProductService.getFeatured(),
          ProductService.getRentalOnly(),
          ProductService.getBestSellers(),
          BlogService.getAll(),
          CMSService.getFAQs(),
          CMSService.getBanners(),
        ]);
        setCategories(cats);
        setFeaturedProducts(prods);
        setRentalProducts(rentals);
        setBestSellers(sellers);
        setBlogPosts(posts.slice(0, 3));
        setFaqs(faqList.slice(0, 5));
        setBanners(bannerList);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Active banners from the dashboard, in display order.
  const activeBanners = useMemo(
    () => banners.filter((b) => b.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [banners]
  );

  // Auto-rotate the hero when more than one banner is active.
  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(
      () => setHeroIndex((i) => (i + 1) % activeBanners.length),
      6000
    );
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section
          id="hero-section"
          className="relative bg-gradient-to-b from-teal-950 via-slate-900 to-slate-950 text-white overflow-hidden py-16 lg:py-24"
        >
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#14b8a6_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {activeBanners.length > 0 ? (
              <BannerHero banners={activeBanners} index={heroIndex} onSelect={setHeroIndex} />
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Messaging & CTAs */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold backdrop-blur-md">
                  <ShieldCheck className="w-4 h-4 text-teal-400" />
                  <span>ISO 13485 Biomedical Certified • 2-Hour Express Delivery</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
                  Medical Equipment, Delivered{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-400 to-teal-200">
                    When You Need It
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                  Doorstep repair &amp; service for your medical equipment, plus trusted rentals and sales
                  for home care, recovery, and critical care. Hospital beds, oxygen concentrators, ICU monitors,
                  and mobility aids with free biomedical setup and continuous 24/7 technical support.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <Link
                    href="/repair"
                    id="hero-repair-btn"
                    className="py-3.5 px-6 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-xl shadow-teal-500/20 text-center transition-all flex items-center justify-center gap-2"
                  >
                    <Wrench className="w-4 h-4" /> Book Repair &amp; Service <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/shop?type=rental"
                    id="hero-rent-btn"
                    className="py-3.5 px-6 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 font-bold text-sm text-center transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-teal-400" /> Rent Equipment
                  </Link>
                  <Link
                    href="/shop?type=buy"
                    id="hero-shop-btn"
                    className="py-3.5 px-6 rounded-2xl bg-teal-950/80 hover:bg-teal-900 text-teal-200 border border-teal-700/60 font-bold text-sm text-center transition-all flex items-center justify-center gap-2"
                  >
                    Buy Equipment
                  </Link>
                </div>

                {/* Trust Key Points */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>Zero Maintenance Liability</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>Sterilized Sealed Units</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>Flexible Monthly Plans</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Hero Visual Card */}
              <div className="lg:col-span-5 relative">
                <div className="relative rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-900/80 shadow-2xl shadow-teal-950/40">
                  <div className="relative aspect-4/3 sm:aspect-16/10">
                    <Image
                      src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80"
                      alt="Electric ICU Hospital Bed with Care Setup"
                      fill
                      priority
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
                  </div>

                  {/* Floating Stat Card */}
                  <div className="p-6">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
                      <span className="text-teal-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" /> Featured ICU Bed
                      </span>
                      <span className="text-slate-400">Paramount Care 5-Function</span>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between">
                      <div>
                        <div className="text-xs text-slate-400">Monthly Home Rental</div>
                        <div className="text-2xl font-black text-white">₹9,500 <span className="text-xs font-normal text-slate-400">/mo</span></div>
                      </div>
                      <Link
                        href="/product/5-function-electric-icu-hospital-bed"
                        className="py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors"
                      >
                        View Bed Specs
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        </section>

        {/* 2. SHOP BY CATEGORY */}
        <section id="categories-section" className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Clinical Equipment Catalog
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Shop &amp; Rent by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 group"
            >
              Browse All Categories ({categories.length})
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {loading && categories.length === 0
              ? Array.from({ length: 6 }).map((_, i) => <CategoryCardSkeleton key={i} />)
              : categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                id={`cat-card-${cat.slug}`}
                className="group flex flex-col bg-white rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-lg hover:shadow-teal-900/5 transition-all p-3 sm:p-4 text-center overflow-hidden"
              >
                <div className="relative aspect-square w-full rounded-xl bg-slate-100 overflow-hidden mb-3">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    className="object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-1 mb-0.5">
                  {cat.name}
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  {cat.productCount} models available
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. FEATURED PRODUCTS */}
        <section id="featured-products-section" className="py-16 bg-white border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
              <div>
                <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                  Physician Recommended
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                  Featured Medical Equipment
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 group"
              >
                View Full Catalog
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {loading && featuredProducts.length === 0
                ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                : featuredProducts
                    .slice(0, 4)
                    .map((product) => (
                      <ProductCard key={product.id} product={product} featuredBadge="Featured" />
                    ))}
            </div>
          </div>
        </section>

        {/* 4. RENTAL EQUIPMENT SECTION & HOW IT WORKS */}
        <section id="rental-highlight-section" className="py-20 bg-slate-900 text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
              <div className="lg:col-span-6 space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-300 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  <span>Cost-Effective Patient Care</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                  Why Buy When You Can Rent at 70% Less Cost?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Most rehabilitation and post-operative recoveries last 1 to 6 months. Our flexible medical equipment
                  rentals eliminate heavy upfront expenses while providing 100% free biomedical servicing, emergency
                  swap guarantee, and easy return pickup when your patient is back on their feet.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700">
                    <div className="text-2xl font-black text-teal-400">₹0</div>
                    <div className="text-xs font-semibold text-white mt-0.5">Zero Maintenance Fee</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Free filter replacements, periodic calibration, and technical servicing.
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700">
                    <div className="text-2xl font-black text-emerald-400">100%</div>
                    <div className="text-xs font-semibold text-white mt-0.5">Deposit Refund Guarantee</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Security deposit returned within 48 hours upon pickup verification.
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    href="/shop?type=rental"
                    className="inline-flex items-center gap-2 py-3 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shadow-lg shadow-teal-500/20"
                  >
                    Browse Rental Fleet ({rentalProducts.length}+ devices) <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* How Rental Works - 5 Progressive Steps */}
              <div className="lg:col-span-6 bg-slate-800/60 p-6 sm:p-8 rounded-3xl border border-slate-700/80 backdrop-blur-md">
                <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-teal-400" />
                  How Equipment Rental Works
                </h3>

                <div className="space-y-4">
                  {[
                    {
                      step: '1',
                      title: 'Select Equipment & Rental Plan',
                      desc: 'Choose from Daily, Weekly, Monthly, 3-Month, 6-Month, or 1-Year plans with dynamic pricing.',
                    },
                    {
                      step: '2',
                      title: 'Enter Patient Address & Notes',
                      desc: 'Specify floor number, elevator access, or specific clinical setup preferences.',
                    },
                    {
                      step: '3',
                      title: 'Confirm Order & Security Deposit',
                      desc: 'Complete payment securely via UPI, Card, NetBanking, or select Cash on Delivery.',
                    },
                    {
                      step: '4',
                      title: 'Express Delivery & Assembly',
                      desc: 'Biomedical technician delivers within 2-4 hours, sanitizes the unit, and demonstrates operation.',
                    },
                    {
                      step: '5',
                      title: 'Flexible Extension or Free Pickup',
                      desc: 'Extend your duration anytime through your customer portal, or click to schedule doorstep collection.',
                    },
                  ].map((s) => (
                    <div key={s.step} className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/40 text-teal-300 font-black text-xs flex items-center justify-center shrink-0">
                        {s.step}
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-white">{s.title}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{s.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Popular Rentals Grid */}
            <div className="pt-8 border-t border-slate-800">
              <div className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-6">
                Most Requested Rental Devices
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {loading && rentalProducts.length === 0
                  ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                  : rentalProducts.slice(0, 4).map((product) => (
                      <ProductCard key={product.id} product={product} featuredBadge="Rental Ready" />
                    ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. BEST SELLERS */}
        <section id="bestsellers-section" className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Highest Customer Satisfaction
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Best Selling Equipment
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 group"
            >
              Shop All Products
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading && bestSellers.length === 0
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : bestSellers.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} featuredBadge="Best Seller" />
                ))}
          </div>
        </section>

        {/* 5.5 REPAIR & SERVICING SHOWCASE */}
        <section id="repair-showcase-section" className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 rounded-3xl p-8 sm:p-12 text-white border border-slate-800 shadow-2xl relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 py-1 px-3 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  <Wrench className="w-3.5 h-3.5" /> Repair • Rent • Sale
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                  Biomedical Equipment Repair &amp; Precision Calibration
                </h2>

                <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                  Don’t let malfunction compromise critical patient care. Our certified biomedical technicians provide
                  rapid 2-hour doorstep diagnosis, NABL-traceable sensor calibration, actuator motor repairs, and genuine OEM spare replacements.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="font-bold text-teal-300 text-sm">2-Hour</div>
                    <div className="text-slate-400 mt-0.5">Urgent ICU dispatch</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="font-bold text-teal-300 text-sm">100% OEM</div>
                    <div className="text-slate-400 mt-0.5">Certified spare parts</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 col-span-2 sm:col-span-1">
                    <div className="font-bold text-teal-300 text-sm">6-Month</div>
                    <div className="text-slate-400 mt-0.5">Service warranty</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <Link
                    href="/repair"
                    className="py-3 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-lg"
                  >
                    Book Repair Inspection <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/shop?type=repair"
                    className="py-3 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs border border-white/20 transition-colors"
                  >
                    View Calibration Packages
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-900/90 rounded-2xl border border-slate-800 p-6 space-y-4">
                <div className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  Equipment Serviced
                </div>

                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-semibold text-white">Oxygen Concentrators</span>
                    <span className="text-teal-400 text-[11px] font-bold">Purity &amp; Sieve Bed Overhaul</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-semibold text-white">Electric ICU Beds</span>
                    <span className="text-teal-400 text-[11px] font-bold">LINAK Actuator Repair</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-semibold text-white">CPAP &amp; BiPAP Machines</span>
                    <span className="text-teal-400 text-[11px] font-bold">Pressure Sensor Calibration</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="font-semibold text-white">Motorized Wheelchairs</span>
                    <span className="text-teal-400 text-[11px] font-bold">Joystick &amp; Motor Diagnostics</span>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-slate-400 text-center">
                  Have an active ticket?{' '}
                  <Link href="/repair?tab=track" className="text-teal-400 font-bold hover:underline">
                    Track Repair Status Here &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. WHY CHOOSE US */}
        <section id="why-choose-us-section" className="py-16 bg-slate-100/70 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                The Zimedcare Difference
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Engineered for Medical Safety &amp; Caregiver Peace of Mind
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">Hospital-Grade Sterilization</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every machine undergoes our rigorous 7-stage biomedical sterilization cycle using hospital-grade
                  virucidal disinfectant. Cannulas, filters, and breathing circuits are 100% factory-sealed disposables.
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">2-Hour Emergency Dispatch</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  When a patient is suddenly discharged or oxygen needs arise urgently, our dedicated biomedical vans
                  reach your doorstep within 2 hours across major metropolitan clusters.
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                  <Wrench className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">Certified Biomedical Engineers</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Our installation technicians are certified biomedical engineers who calibrate pressure, verify oxygen
                  purity levels with ultrasonic sensors, and thoroughly train family caregivers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. TESTIMONIALS */}
        <section id="testimonials-section" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
              Patient &amp; Physician Reviews
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Trusted by 15,000+ Recovering Families
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Dr. Suresh Menon',
                role: 'Senior Consultant Cardiologist',
                location: 'Mumbai',
                rating: 5,
                text: 'I routinely refer my post-CABG and cardiac rehab patients to Zimedcare. Their Philips EverFlo concentrators and Mindray monitors arrive with biomedical calibration certificates that I can trust implicitly.',
              },
              {
                name: 'Ananya Sharma',
                role: 'Caregiver for Elderly Mother',
                location: 'Bangalore',
                rating: 5,
                text: 'Renting the 5-function electric ICU bed was the best decision for my mother post-hip replacement. The delivery team assembled it smoothly on the 4th floor, and picking it up after 2 months was completely hassle-free.',
              },
              {
                name: 'Vikram Joshi',
                role: 'COPD Home Care',
                location: 'Delhi NCR',
                rating: 5,
                text: 'Their 24/7 hotline is truly real. At 11 PM when our humidifier bottle developed a slight whistle, an engineer guided me through the seal adjustment in 3 minutes. Truly professional service.',
              },
            ].map((t, idx) => (
              <div
                key={idx}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <Quote className="w-8 h-8 text-teal-100 mb-2" />
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-6 italic">
                    &ldquo;{t.text}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center">
                    {t.name.split(' ')[1] ? t.name.split(' ')[1].charAt(0) : t.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{t.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.role} • {t.location}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8. FAQ PREVIEW */}
        <section id="faq-preview-section" className="py-16 bg-white border-y border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Got Questions?
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="border border-slate-200 rounded-2xl overflow-hidden transition-all bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 font-bold text-xs sm:text-sm text-slate-900 hover:text-teal-700 transition-colors"
                    >
                      <span>{faq.question}</span>
                      <span className="text-slate-400 text-lg font-mono">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-8">
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                Read All Frequently Asked Questions <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 9. LATEST BLOG / CLINICAL GUIDES */}
        <section id="blog-preview-section" className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Clinical Care Bulletins
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Latest Patient Care Guides
              </h2>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 group"
            >
              View All Articles
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading && blogPosts.length === 0
              ? Array.from({ length: 3 }).map((_, i) => <BlogCardSkeleton key={i} />)
              : blogPosts.map((post) => (
              <div
                key={post.id}
                className="group flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-teal-500/50 hover:shadow-lg transition-all"
              >
                <Link href={`/blog/${post.slug}`} className="relative aspect-16/10 bg-slate-100 overflow-hidden">
                  <Image
                    src={post.featuredImage}
                    alt={post.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/90 backdrop-blur-md text-slate-900 shadow-xs">
                    {post.category}
                  </span>
                </Link>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium mb-1.5">
                      {post.publishedAt} • {post.readingTime}
                    </div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2 mb-2"
                    >
                      {post.title}
                    </Link>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{post.author.name}</span>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                    >
                      Read Guide <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 10. CONTACT / EMERGENCY SUPPORT CTA */}
        <section id="contact-cta-section" className="bg-teal-900 text-white py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center lg:text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Need Guidance on Medical Equipment Sizing or Rental?
              </h2>
              <p className="text-xs sm:text-sm text-teal-100 max-w-xl">
                Speak directly with our on-duty biomedical specialists. We will recommend the exact specification
                tailored to your physician&apos;s prescription.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <a
                href="tel:+917977336546"
                className="py-3 px-6 rounded-xl bg-white hover:bg-slate-100 text-teal-950 font-bold text-xs shadow-lg transition-colors flex items-center gap-2"
              >
                <PhoneCall className="w-4 h-4 text-teal-700" /> Call +91 7977336546
              </a>
              <Link
                href="/contact"
                className="py-3 px-6 rounded-xl bg-teal-800 hover:bg-teal-700 text-white border border-teal-600 font-bold text-xs transition-colors flex items-center gap-2"
              >
                Submit Hospital Enquiry
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
