'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { Product, Category } from '@/types';
import { ShieldCheck, Sparkles, HelpCircle, ChevronDown, Wrench, MapPin } from 'lucide-react';

interface RentalCity {
  slug: string;
  name: string;
}

interface CategoryPageClientProps {
  category: Category;
  products: Product[];
  rentalCities?: RentalCity[];
}

interface CategorySeoBlock {
  mainH2: string;
  rent: { h3: string; body: string };
  buy: { h3: string; body: string };
  repair: { h3: string; body: string };
}

function buildCategorySeo(name: string): CategorySeoBlock {
  return {
    mainH2: `${name} — Rent, Buy & Repair in India`,
    rent: {
      h3: `${name} on Rent | ${name} Rental`,
      body: `Get ${name} on rent for home care. Daily, weekly, and monthly rental plans available with free doorstep delivery across India.`,
    },
    buy: {
      h3: `Buy ${name} | ${name} Price in India`,
      body: `Buy ${name} at the best price in India. Certified OEM products from top brands. Free delivery and professional biomedical installation included.`,
    },
    repair: {
      h3: `${name} Repair | ${name} Service`,
      body: `Expert ${name} repair and service by certified biomedical engineers. We service all major ${name} brands across India.`,
    },
  };
}

const CATEGORY_SEO: Record<string, CategorySeoBlock> = {
  'oxygen-concentrator': {
    mainH2: 'Oxygen Concentrator & O2 Concentrator — Rent, Buy & Repair in India',
    rent: {
      h3: 'Oxygen Concentrator on Rent | O2 Concentrator Rental',
      body: 'Need an oxygen concentrator on rent? We offer portable oxygen concentrators, home oxygen concentrators, and O2 concentrator machines on daily, weekly, and monthly rental plans. Free doorstep delivery for oxygen machine rental across India.',
    },
    buy: {
      h3: 'Buy Oxygen Concentrator | O2 Concentrator Price in India',
      body: 'Buy oxygen concentrator and O2 concentrator machines at the best price in India. We stock portable oxygen concentrators, home oxygen concentrator machines, and concentrator oxygen machines from top brands.',
    },
    repair: {
      h3: 'Oxygen Concentrator Repair | O2 Concentrator Service',
      body: 'Get your oxygen concentrator or O2 concentrator repaired by certified biomedical engineers. We service portable and home oxygen concentrator machines, and all major O2 concentrator brands.',
    },
  },
  'hospital-bed': {
    mainH2: 'Hospital Bed & Patient Bed — Rent, Buy & Repair in India',
    rent: {
      h3: 'Hospital Bed on Rent | Patient Bed Rental',
      body: 'Get hospital beds and patient beds on rent for home care. We offer ICU beds, electric hospital beds, and attendant-care beds on daily, weekly, and monthly rental plans with free home delivery.',
    },
    buy: {
      h3: 'Buy Hospital Bed | Patient Bed Price in India',
      body: 'Buy hospital beds and patient beds at the best price in India. Choose from manual, electric, and semi-electric models. Free delivery and professional biomedical installation included.',
    },
    repair: {
      h3: 'Hospital Bed Repair | Patient Bed Service',
      body: 'Expert hospital bed and patient bed repair service. We fix electric motors, side rails, and height-adjustment mechanisms for all major hospital bed and patient care bed brands.',
    },
  },
  'wheelchair': {
    mainH2: 'Wheelchair — Rent, Buy & Repair in India',
    rent: {
      h3: 'Wheelchair on Rent | Wheelchair Rental',
      body: 'Get manual, foldable, or electric wheelchairs on rent. Daily, weekly, and monthly wheelchair rental plans available with free home delivery across India.',
    },
    buy: {
      h3: 'Buy Wheelchair | Wheelchair Price in India',
      body: 'Buy manual, electric, or lightweight wheelchairs at the best price in India. We stock a wide range of wheelchairs for home care, hospital use, and outdoor mobility.',
    },
    repair: {
      h3: 'Wheelchair Repair | Wheelchair Service',
      body: 'Expert wheelchair repair for manual, electric, and motorized wheelchairs. We fix wheels, frames, armrests, and footrests for all major wheelchair brands.',
    },
  },
  'cpap': {
    mainH2: 'CPAP Machine — Rent, Buy & Repair in India',
    rent: {
      h3: 'CPAP Machine on Rent | CPAP Rental',
      body: 'Try a CPAP machine on rent before you buy. We offer CPAP, BiPAP, and Auto-CPAP machines on monthly rental plans with free setup and mask fitting.',
    },
    buy: {
      h3: 'Buy CPAP Machine | CPAP Price in India',
      body: 'Buy CPAP and BiPAP machines at the best price in India. Resmed, Philips, and DeVilbiss models available. Free delivery and biomedical setup included.',
    },
    repair: {
      h3: 'CPAP Machine Repair | CPAP Service',
      body: 'Expert CPAP and BiPAP machine repair by certified biomedical engineers. We service all major CPAP machine brands and replace masks, tubing, and filters.',
    },
  },
  'bipap': {
    mainH2: 'BiPAP Machine & VPAP — Rent, Buy & Repair in India',
    rent: {
      h3: 'BiPAP Machine on Rent | BiPAP Rental',
      body: 'Get a BiPAP machine on rent for home therapy. We offer BiPAP, Auto BiPAP, and VPAP devices on monthly rental plans with free home setup. All major brands available.',
    },
    buy: {
      h3: 'Buy BiPAP Machine | BiPAP Price in India',
      body: 'Buy BiPAP machine and VPAP devices at the best price in India. ResMed Lumis, Philips DreamStation, and other top BiPAP machines available. Free delivery and biomedical setup.',
    },
    repair: {
      h3: 'BiPAP Machine Repair | VPAP Service',
      body: 'Expert BiPAP machine and VPAP repair by certified biomedical engineers. We service ResMed, Philips, and all major BiPAP machine brands across India.',
    },
  },
  'air-bed': {
    mainH2: 'Air Bed & Anti-Decubitus Mattress — Rent, Buy & Repair in India',
    rent: {
      h3: 'Air Bed on Rent | Anti-Decubitus Mattress Rental',
      body: 'Rent an air bed or anti-decubitus mattress for home care. Ideal for bedridden patients for pressure sore prevention. Daily, weekly, and monthly rental plans with free delivery.',
    },
    buy: {
      h3: 'Buy Air Bed | Anti-Decubitus Mattress Price in India',
      body: 'Buy air bed and anti-decubitus air mattress at the best price in India. Alternating pressure mattresses for bedridden and paralysis patients. Free delivery pan-India.',
    },
    repair: {
      h3: 'Air Bed Repair | Air Mattress Pump Service',
      body: 'Expert air bed and air mattress pump repair by certified biomedical engineers. We fix compressors, valves, and cells for all major anti-decubitus mattress brands.',
    },
  },
  'suction-machine': {
    mainH2: 'Suction Machine — Rent, Buy & Repair in India',
    rent: {
      h3: 'Suction Machine on Rent | Suction Machine Rental',
      body: 'Rent a medical suction machine for home care. Portable and electric suction machines available on daily, weekly, and monthly rental plans with free delivery across India.',
    },
    buy: {
      h3: 'Buy Suction Machine | Suction Machine Price in India',
      body: 'Buy medical suction machine at the best price in India. Portable suction machines and high-flow electric suction units from top brands. Free delivery & installation.',
    },
    repair: {
      h3: 'Suction Machine Repair | Suction Pump Service',
      body: 'Expert suction machine repair and pump servicing by certified biomedical engineers. We repair portable and electric suction machines of all major brands across India.',
    },
  },
  'portable-ventilator': {
    mainH2: 'Portable Ventilator — Rent, Buy & Repair in India',
    rent: {
      h3: 'Portable Ventilator on Rent | Home Ventilator Rental',
      body: 'Rent a portable ventilator for home respiratory care. Travel and home ventilators available on monthly rental plans with free delivery and biomedical setup across India.',
    },
    buy: {
      h3: 'Buy Portable Ventilator | Home Ventilator Price in India',
      body: 'Buy portable and home ventilators at the best price in India. Certified OEM devices from top brands with free delivery and professional biomedical installation.',
    },
    repair: {
      h3: 'Portable Ventilator Repair | Ventilator AMC Service',
      body: 'Expert portable ventilator repair and AMC service by certified biomedical engineers. We service home and travel ventilators of all major brands across India.',
    },
  },
};

export default function CategoryPageClient({ category, products, rentalCities }: CategoryPageClientProps) {
  const [activeSubCategory, setActiveSubCategory] = useState<string>('all');
  const [acquisitionMode, setAcquisitionMode] = useState<'all' | 'rent' | 'buy'>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const categorySeo = CATEGORY_SEO[category.slug] ?? buildCategorySeo(category.name);

  const displayedProducts = products.filter((p) => {
    if (activeSubCategory !== 'all' && p.subCategory !== activeSubCategory) return false;
    if (acquisitionMode === 'rent' && !p.rental.enabled) return false;
    if (acquisitionMode === 'buy' && !p.purchase.enabled) return false;
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link href="/" className="hover:text-teal-700">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-teal-700">Categories</Link>
          <span>/</span>
          <span className="font-semibold text-slate-900">{category.name}</span>
        </div>

        {/* Category Hero Banner */}
        <div className="relative rounded-3xl bg-slate-900 text-white overflow-hidden p-8 sm:p-12 mb-10 border border-slate-800 shadow-xl shadow-teal-950/20">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 hidden md:block overflow-hidden pointer-events-none">
            <Image
              src={category.image}
              alt={category.name}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              Certified Clinical Category
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {category.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              {category.description}
            </p>

            <div className="flex items-center gap-4 pt-2 text-xs text-teal-200">
              <span>{products.length} models available</span>
              <span>•</span>
              <span>Daily, Monthly &amp; Long-term rental available</span>
            </div>
          </div>
        </div>

        {/* Long Description (SEO content) */}
        {category.longDescription && (
          <div className="mb-10 max-w-3xl">
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {category.longDescription}
            </p>
          </div>
        )}

        {/* Subcategories Tabs & Mode Switcher */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <button
              type="button"
              onClick={() => setActiveSubCategory('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeSubCategory === 'all'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Types ({products.length})
            </button>
            {(category.subCategories || []).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSubCategory(sub)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeSubCategory === sub
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          <div className="inline-flex bg-slate-200 p-1 rounded-xl shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setAcquisitionMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                acquisitionMode === 'all' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Modes
            </button>
            <button
              type="button"
              onClick={() => setAcquisitionMode('rent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                acquisitionMode === 'rent' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <Sparkles className="w-3 h-3" /> Rentals
            </button>
            <button
              type="button"
              onClick={() => setAcquisitionMode('buy')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                acquisitionMode === 'buy' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Purchase
            </button>
          </div>
        </div>

        {/* Product Grid */}
        {displayedProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center my-8">
            <h3 className="text-base font-bold text-slate-900 mb-1">No products found for this selection</h3>
            <p className="text-xs text-slate-500 mb-6">
              Try switching back to &ldquo;All Types&rdquo; or change the acquisition mode.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveSubCategory('all');
                setAcquisitionMode('all');
              }}
              className="px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl"
            >
              Show All in Category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        {/* Rent · Buy · Repair keyword section — always in HTML for Google */}
        {categorySeo && (
          <section className="mt-16 mb-10">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-6">
              {categorySeo.mainH2}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-teal-50 rounded-2xl border border-teal-100 p-6">
                <h3 className="text-sm font-black text-teal-800 mb-2">{categorySeo.rent.h3}</h3>
                <p className="text-xs text-teal-900/70 leading-relaxed">{categorySeo.rent.body}</p>
                <Link href="/rent" className="mt-3 inline-block text-xs font-bold text-teal-700 hover:underline">
                  View rental plans →
                </Link>
              </div>
              <div className="bg-blue-50 rounded-2xl border border-blue-100 p-6">
                <h3 className="text-sm font-black text-blue-800 mb-2">{categorySeo.buy.h3}</h3>
                <p className="text-xs text-blue-900/70 leading-relaxed">{categorySeo.buy.body}</p>
                <Link href="/buy" className="mt-3 inline-block text-xs font-bold text-blue-700 hover:underline">
                  Browse products to buy →
                </Link>
              </div>
              <div className="bg-orange-50 rounded-2xl border border-orange-100 p-6">
                <h3 className="text-sm font-black text-orange-800 mb-2">{categorySeo.repair.h3}</h3>
                <p className="text-xs text-orange-900/70 leading-relaxed">{categorySeo.repair.body}</p>
                <Link href="/repair" className="mt-3 inline-block text-xs font-bold text-orange-700 hover:underline">
                  Book repair service →
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* City × Category internal links */}
        <section className="mt-16 mb-10">
          <div className="flex items-center gap-2 mb-5">
            <MapPin className="w-5 h-5 text-teal-600" />
            <h2 className="text-xl font-black text-slate-900">
              {category.name} Services by City
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { slug: 'mumbai', name: 'Mumbai', area: 'Mira-Bhayandar · Thane · Navi Mumbai' },
              { slug: 'pune', name: 'Pune', area: 'Mangalwar Peth · Shivajinagar · Kothrud' },
              { slug: 'lucknow', name: 'Lucknow', area: 'Chinhat · Gomti Nagar · Hazratganj' },
            ].map((city) => (
              <div key={city.slug} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="font-black text-slate-900 text-sm">{city.name}</div>
                <p className="text-xs text-slate-500">{city.area}</p>
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href={`/location/${city.slug}/rent/${category.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
                  >
                    <Sparkles className="w-3 h-3" />
                    Rent {category.name} in {city.name}
                  </Link>
                  <Link
                    href={`/location/${city.slug}/repair/${category.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700 hover:underline"
                  >
                    <Wrench className="w-3 h-3" />
                    Repair {category.name} in {city.name}
                  </Link>
                  <Link
                    href={`/location/${city.slug}/buy`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:underline"
                  >
                    Buy {category.name} in {city.name} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* City × Category Internal Links */}
        <div className="mt-12 p-6 bg-white rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 mb-5">
            <MapPin className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              {category.name} Services by City
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {([
              { slug: 'mumbai', name: 'Mumbai' },
              { slug: 'pune', name: 'Pune' },
              { slug: 'lucknow', name: 'Lucknow' },
            ]).map((city) => (
              <div key={city.slug} className="space-y-2">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{city.name}</div>
                <div className="flex gap-2">
                  <Link
                    href={`/location/${city.slug}/rent/${category.slug}`}
                    className="flex-1 text-center text-xs font-bold py-2 px-3 rounded-xl bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 transition-colors"
                  >
                    Rent
                  </Link>
                  <Link
                    href={`/location/${city.slug}/repair/${category.slug}`}
                    className="flex-1 text-center text-xs font-bold py-2 px-3 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
                  >
                    Repair
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category FAQs */}
        {category.faqs && category.faqs.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center gap-2 mb-6">
              <HelpCircle className="w-5 h-5 text-teal-600" />
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-3 max-w-3xl">
              {category.faqs.map((faq) => (
                <div key={faq.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(openFaqId === faq.id ? null : faq.id)}
                    className="w-full flex items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="text-sm font-bold text-slate-900">{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-teal-600 shrink-0 transition-transform ${openFaqId === faq.id ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaqId === faq.id && (
                    <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {rentalCities && rentalCities.length > 0 && (
        <section className="bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <h2 className="text-lg font-black text-slate-900 mb-1">
              Rent {category.name} in Your City
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Free doorstep delivery, biomedical setup, and 24/7 support — available across India.
            </p>
            <div className="flex flex-wrap gap-2">
              {rentalCities.map((city) => (
                <Link
                  key={city.slug}
                  href={`/location/${city.slug}/rent/${category.slug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-50 border border-teal-100 hover:border-teal-400 hover:bg-teal-100 text-xs font-semibold text-teal-800 transition-colors"
                >
                  {city.name} →
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}
