'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { Product, Category } from '@/types';
import { ProductService, CategoryService } from '@/services';
import { ShieldCheck, ArrowLeft, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeSubCategory, setActiveSubCategory] = useState<string>('all');
  const [acquisitionMode, setAcquisitionMode] = useState<'all' | 'rent' | 'buy'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [cat, allProds] = await Promise.all([
        CategoryService.getBySlug(slug),
        ProductService.getAll(),
      ]);
      setCategory(cat);
      if (cat) {
        const catProds = allProds.filter((p) => p.categoryId === cat.id);
        setProducts(catProds);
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
          <div className="h-48 rounded-3xl bg-slate-200 animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Category Not Found</h1>
          <p className="text-xs text-slate-500 mb-6">
            The category you are looking for does not exist or has been relocated.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Catalog
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Filter by subcategory and mode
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

        {/* Subcategories Tabs & Mode Switcher */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200">
          {/* Sub-Category Pills */}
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

          {/* Mode Selector */}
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
      </main>

      <Footer />
    </div>
  );
}
