'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { Product } from '@/types';
import { ProductService } from '@/services';
import { Search, SlidersHorizontal, Sparkles, ArrowRight } from 'lucide-react';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(query);
  const [prevQuery, setPrevQuery] = useState(query);
  const [filterMode, setFilterMode] = useState<'all' | 'rent' | 'buy'>('all');

  if (prevQuery !== query) {
    setPrevQuery(query);
    setSearchTerm(query);
  }

  useEffect(() => {
    async function load() {
      setLoading(true);
      const prods = await ProductService.getAll();
      setProducts(prods);
      setLoading(false);
    }
    load();
  }, []);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const q = searchTerm.toLowerCase();
    return products.filter((p) => {
      if (filterMode === 'rent' && !p.rental.enabled) return false;
      if (filterMode === 'buy' && !p.purchase.enabled) return false;

      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(q))
      );
    });
  }, [products, searchTerm, filterMode]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Search Header Bar */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs mb-8">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Medical Equipment Search
            </h1>
            <div className="relative">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by equipment, brand (Philips, Paramount), SKU..."
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-100 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 outline-hidden font-medium"
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-4" />
            </div>

            {/* Popular Suggested Searches */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-slate-500">
              <span className="font-semibold">Suggested:</span>
              {['Oxygen Concentrator', 'Electric Bed', 'Wheelchair', 'BiPAP', 'ICU Monitor', 'DVT Pump'].map(
                (term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchTerm(term)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 font-medium transition-colors"
                  >
                    {term}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* Results Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="text-xs sm:text-sm text-slate-600">
            {searchTerm ? (
              <span>
                Found <strong>{searchResults.length}</strong> medical equipment results for &ldquo;
                <strong className="text-slate-900">{searchTerm}</strong>&rdquo;
              </span>
            ) : (
              <span>Please type a keyword above to search our medical catalog.</span>
            )}
          </div>

          {/* Mode Switcher */}
          <div className="inline-flex bg-slate-200 p-1 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Modes
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('rent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterMode === 'rent' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Rentals
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('buy')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterMode === 'buy' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Purchase
            </button>
          </div>
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : searchResults.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center my-8 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No equipment matches your search</h3>
            <p className="text-xs text-slate-500 mb-6">
              Check spelling or explore our equipment categories directly.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
            >
              Browse Full Catalog <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {searchResults.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 w-full">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Medical Equipment Search</h1>
        </div>
      </div>
    }>
      <SearchResultsContent />
    </Suspense>
  );
}
