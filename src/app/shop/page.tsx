'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { Product, Category, RepairServicePackage } from '@/types';
import { ProductService, CategoryService, RepairService } from '@/services';
import {
  Filter,
  SlidersHorizontal,
  Grid,
  List,
  ChevronDown,
  X,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Search,
  Wrench,
  Clock,
  ArrowRight,
} from 'lucide-react';

function ShopContent() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type'); // 'rental' or 'buy'
  const initialCategory = searchParams.get('category');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'rent' | 'buy' | 'repair'>(
    initialType === 'rental' || initialType === 'rent'
      ? 'rent'
      : initialType === 'buy' || initialType === 'sale'
      ? 'buy'
      : initialType === 'repair'
      ? 'repair'
      : 'all'
  );
  const [repairPackages, setRepairPackages] = useState<RepairServicePackage[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [prods, cats, repPkgs] = await Promise.all([
        ProductService.getAll(),
        CategoryService.getAll(),
        RepairService.getPackages(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setRepairPackages(repPkgs);
      setLoading(false);
    }
    load();
  }, []);

  // Compute available brands
  const allBrands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set);
  }, [products]);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Status
        if (p.status !== 'published') return false;

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q);
          if (!matches) return false;
        }

        // Category
        if (selectedCategory !== 'all') {
          const cat = categories.find((c) => c.slug === selectedCategory);
          if (cat && p.categoryId !== cat.id) return false;
        }

        // Order type
        if (orderTypeFilter === 'rent' && !p.rental.enabled) return false;
        if (orderTypeFilter === 'buy' && !p.purchase.enabled) return false;

        // Brand
        if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) {
          return false;
        }

        // Price (check purchase price or rental monthly price)
        const effectivePrice =
          orderTypeFilter === 'rent'
            ? p.rental.monthly || p.rental.daily || 0
            : p.purchase.salePrice || p.rental.monthly || 0;
        if (effectivePrice > maxPrice) return false;

        // In Stock
        if (inStockOnly && p.inventory.quantity <= 0) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') {
          const priceA = a.purchase.salePrice || a.rental.monthly || 0;
          const priceB = b.purchase.salePrice || b.rental.monthly || 0;
          return priceA - priceB;
        }
        if (sortBy === 'price-high') {
          const priceA = a.purchase.salePrice || a.rental.monthly || 0;
          const priceB = b.purchase.salePrice || b.rental.monthly || 0;
          return priceB - priceA;
        }
        if (sortBy === 'rating') {
          return b.rating - a.rating;
        }
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        // default popular
        return b.reviewsCount - a.reviewsCount;
      });
  }, [
    products,
    categories,
    selectedCategory,
    orderTypeFilter,
    selectedBrands,
    maxPrice,
    inStockOnly,
    sortBy,
    searchQuery,
  ]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setOrderTypeFilter('all');
    setSelectedBrands([]);
    setMaxPrice(150000);
    setInStockOnly(false);
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    orderTypeFilter !== 'all' ||
    selectedBrands.length > 0 ||
    maxPrice < 150000 ||
    inStockOnly ||
    searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Breadcrumb & Title */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
            <Link href="/" className="hover:text-teal-700">Home</Link>
            <span>/</span>
            <span className="font-semibold text-slate-900">Medical Equipment Catalog</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {orderTypeFilter === 'rent'
                  ? 'Medical Equipment for Rent'
                  : orderTypeFilter === 'buy'
                  ? 'Medical Equipment for Sale'
                  : orderTypeFilter === 'repair'
                  ? 'Biomedical Equipment Repair & Calibration'
                  : 'All Medical Equipment & Services'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {orderTypeFilter === 'repair'
                  ? `Showing ${repairPackages.length} standardized biomedical maintenance & calibration packages with 2-hr doorstep dispatch`
                  : `Showing ${filteredProducts.length} certified medical devices available for home delivery`}
              </p>
            </div>

            {/* Quick Acquisition Mode Toggle */}
            <div className="inline-flex bg-slate-200/80 p-1 rounded-xl shrink-0 self-start sm:self-auto flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setOrderTypeFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  orderTypeFilter === 'all'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setOrderTypeFilter('buy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  orderTypeFilter === 'buy'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sale (Buy)
              </button>
              <button
                type="button"
                onClick={() => setOrderTypeFilter('rent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  orderTypeFilter === 'rent'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3 h-3" /> Rent
              </button>
              <button
                type="button"
                onClick={() => setOrderTypeFilter('repair')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  orderTypeFilter === 'repair'
                    ? 'bg-teal-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wrench className="w-3 h-3" /> Repair
              </button>
            </div>
          </div>
        </div>

        {/* Layout with Sidebar & Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block space-y-6 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-teal-700" /> Filter Catalog
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs text-rose-600 hover:underline font-semibold"
                  >
                    Reset All
                  </button>
                )}
              </div>

              {/* Keyword Search */}
              <div className="py-4 border-b border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Search Within Results
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Filter by keyword or SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-600 outline-hidden"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* Categories Filter */}
              <div className="py-4 border-b border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Category
                </label>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-teal-50 text-teal-900 font-bold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>All Categories</span>
                    <span>{products.length}</span>
                  </button>

                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCategory(c.slug)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                        selectedCategory === c.slug
                          ? 'bg-teal-50 text-teal-900 font-bold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-slate-400">{c.productCount}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Brands Filter */}
              <div className="py-4 border-b border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Certified Brands
                </label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {allBrands.map((brand) => (
                    <label
                      key={brand}
                      className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>{brand}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="py-4 border-b border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Max Price
                  </label>
                  <span className="text-xs font-extrabold text-teal-800">
                    Up to ₹{maxPrice.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={200000}
                  step={1000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-medium">
                  <span>₹1,000</span>
                  <span>₹2,00,000+</span>
                </div>
              </div>

              {/* Availability Filter */}
              <div className="pt-4">
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="font-semibold">In-Stock Only (Immediate Dispatch)</span>
                </label>
              </div>
            </div>

            {/* Biomedical Trust Banner */}
            <div className="p-4 rounded-2xl bg-teal-950 text-teal-100 text-xs space-y-2 border border-teal-800">
              <div className="flex items-center gap-2 font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                Sanitization Guarantee
              </div>
              <p className="text-[11px] text-teal-200/80 leading-relaxed">
                All rental items undergo 7-stage virucidal disinfection and complete sensor calibration before
                dispatch.
              </p>
            </div>
          </aside>

          {/* Main Product Grid Column */}
          <div className="lg:col-span-3">
            {/* Top Toolbar */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs mb-6 flex flex-wrap items-center justify-between gap-3">
              {/* Mobile Filter Button */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                {hasActiveFilters && (
                  <span className="w-2 h-2 rounded-full bg-teal-600" />
                )}
              </button>

              <div className="text-xs text-slate-500 font-medium">
                Showing <strong className="text-slate-900">{filteredProducts.length}</strong> items
              </div>

              {/* Sorting & Layout */}
              <div className="flex items-center gap-3 ml-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="hidden sm:inline">Sort By:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-slate-100 hover:bg-slate-200 border-none text-xs font-bold text-slate-800 rounded-xl px-3 py-1.5 outline-hidden cursor-pointer"
                  >
                    <option value="popular">Most Popular</option>
                    <option value="rating">Highest Rated</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="newest">Newest Arrivals</option>
                  </select>
                </div>

                <div className="hidden sm:flex items-center border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 ${
                      viewMode === 'grid' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'
                    }`}
                    aria-label="Grid layout"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 ${
                      viewMode === 'list' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'
                    }`}
                    aria-label="List layout"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filters Pills */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-xs text-slate-400 font-medium">Active Filters:</span>
                {selectedCategory !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium shadow-2xs">
                    Category: {categories.find((c) => c.slug === selectedCategory)?.name}
                    <X
                      className="w-3 h-3 cursor-pointer text-slate-400 hover:text-slate-800"
                      onClick={() => setSelectedCategory('all')}
                    />
                  </span>
                )}
                {orderTypeFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium shadow-2xs">
                    Mode: {orderTypeFilter === 'rent' ? 'Rentals' : 'Purchase'}
                    <X
                      className="w-3 h-3 cursor-pointer text-slate-400 hover:text-slate-800"
                      onClick={() => setOrderTypeFilter('all')}
                    />
                  </span>
                )}
                {selectedBrands.map((b) => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium shadow-2xs"
                  >
                    Brand: {b}
                    <X
                      className="w-3 h-3 cursor-pointer text-slate-400 hover:text-slate-800"
                      onClick={() => toggleBrand(b)}
                    />
                  </span>
                ))}
                {maxPrice < 150000 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium shadow-2xs">
                    Max: ₹{maxPrice.toLocaleString('en-IN')}
                    <X
                      className="w-3 h-3 cursor-pointer text-slate-400 hover:text-slate-800"
                      onClick={() => setMaxPrice(150000)}
                    />
                  </span>
                )}
                {inStockOnly && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium shadow-2xs">
                    In Stock
                    <X
                      className="w-3 h-3 cursor-pointer text-slate-400 hover:text-slate-800"
                      onClick={() => setInStockOnly(false)}
                    />
                  </span>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs text-rose-600 hover:underline font-semibold ml-1"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Products or Repair Packages Grid */}
            {orderTypeFilter === 'repair' ? (
              <div className="space-y-6">
                {/* Repair Hero Banner */}
                <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-teal-950 rounded-3xl p-6 sm:p-8 text-white border border-teal-800/60 shadow-xl relative overflow-hidden">
                  <div className="max-w-2xl space-y-3 relative z-10">
                    <div className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      <Wrench className="w-3.5 h-3.5" /> NABL-Traceable Biomedical Repairs
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                      Doorstep Calibration, Motor Overhauls &amp; Virucidal Servicing
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Need urgent maintenance for an Oxygen Concentrator, ICU Bed, CPAP/BiPAP, or Motorized Wheelchair?
                      Our certified biomedical engineers reach your home or clinic with genuine OEM spares and precision digital calibrators.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        href="/repair"
                        className="py-2.5 px-5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-md"
                      >
                        Book Custom Repair Inspection <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href="/repair"
                        className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs border border-white/20 transition-colors"
                      >
                        Track Ticket Status
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Repair Packages List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {repairPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-teal-400 hover:shadow-lg transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200 mb-1">
                              {pkg.category}
                            </span>
                            <h3 className="text-base font-bold text-slate-900 leading-tight">
                              {pkg.title}
                            </h3>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-lg font-black text-slate-900">₹{pkg.basePrice}</div>
                            <div className="text-[10px] text-slate-400 font-medium">starting cost</div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {pkg.description}
                        </p>

                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Included Diagnostics &amp; Care
                          </div>
                          {pkg.features.map((f, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          <span className="font-semibold">{pkg.turnaroundTime}</span>
                        </div>
                        <Link
                          href={`/repair?equipment=${encodeURIComponent(pkg.title)}`}
                          className="py-2 px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                        >
                          Book Service <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-12">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center my-8">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">No equipment matches your filters</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
                  Try widening your price range, clearing brand selections, or searching for other medical equipment.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="py-2.5 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
                    : 'space-y-4'
                }
              >
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Filter Modal */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-sm lg:hidden">
            <div className="ml-auto w-full max-w-sm bg-white h-full overflow-y-auto p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
                  <h3 className="font-bold text-base text-slate-900">Filter Equipment</h3>
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Categories */}
                <div className="mb-6">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Category</div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className={`w-full text-left p-2 rounded-lg text-xs font-semibold ${
                        selectedCategory === 'all' ? 'bg-teal-50 text-teal-800' : 'text-slate-700'
                      }`}
                    >
                      All Categories
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCategory(c.slug)}
                        className={`w-full text-left p-2 rounded-lg text-xs font-semibold ${
                          selectedCategory === c.slug ? 'bg-teal-50 text-teal-800' : 'text-slate-700'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brands */}
                <div className="mb-6">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Brand</div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {allBrands.map((b) => (
                      <label key={b} className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(b)}
                          onChange={() => toggleBrand(b)}
                        />
                        <span>{b}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Price */}
                <div className="mb-6">
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                    <span>Max Price</span>
                    <span className="text-teal-700">₹{maxPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min={1000}
                    max={200000}
                    step={1000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <ShopContent />
    </Suspense>
  );
}
