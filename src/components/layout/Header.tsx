'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShoppingCart,
  Heart,
  Scale,
  Menu,
  X,
  Phone,
  User,
  ChevronDown,
  ShieldCheck,
  Building2,
  Clock,
  Sparkles,
  Layers,
  ArrowRight,
  Wrench,
  Sun,
  Moon,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCompare } from '@/context/CompareContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Product, Category, SiteSettings } from '@/types';
import { ProductService, CategoryService, CMSService } from '@/services';
import CartDrawer from '@/components/cart/CartDrawer';

export default function Header() {
  const router = useRouter();
  const { cartCount, setIsCartDrawerOpen } = useCart();
  const { wishlist } = useWishlist();
  const { compareList } = useCompare();
  const { user, role, loginAs, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [categories, setCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  // Search & Autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Navigation Menus
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadData() {
      const [cats, prods, sets] = await Promise.all([
        CategoryService.getAll(),
        ProductService.getAll(),
        CMSService.getSettings(),
      ]);
      setCategories(cats);
      setAllProducts(prods);
      setSettings(sets);
    }
    loadData();
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [searchQuery, allProducts]);

  // Click outside search / account menus
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setIsMobileMenuOpen(false);
    }
  };

  // Shared class for the primary desktop nav links.
  const navLinkClass =
    'px-3 py-2 text-sm font-semibold text-slate-700 hover:text-teal-700 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap';

  return (
    <>
      {/* Top Announcement Bar */}
      {settings?.announcementActive && (
        <div
          id="announcement-bar"
          className="bg-slate-900 text-slate-200 text-xs py-2 px-4 border-b border-slate-800"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0 text-slate-300">
              <span className="hidden sm:inline-flex items-center gap-1 font-semibold text-teal-400 bg-teal-950/80 px-2 py-0.5 rounded border border-teal-800 text-[11px] shrink-0">
                <Clock className="w-3 h-3" /> 24/7 Response
              </span>
              <span className="truncate">{settings.announcementText}</span>
            </div>

            <div className="flex items-center gap-4 shrink-0 text-xs">
              <a
                href={`tel:${settings.emergencyPhone}`}
                className="hidden md:flex items-center gap-1 font-bold text-teal-400 hover:text-teal-300 whitespace-nowrap"
              >
                <Phone className="w-3 h-3" />
                Emergency Helpline: {settings.emergencyPhone}
              </a>

              <div className="flex items-center gap-2 pl-3 border-l border-slate-700">
                <span className="text-slate-400 text-[11px]">Role:</span>
                <button
                  type="button"
                  onClick={() => loginAs(role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all whitespace-nowrap ${
                    role === 'ADMIN'
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Click to toggle Admin / Customer role view"
                >
                  {role === 'ADMIN' ? 'Admin Active' : 'Switch to Admin'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Header */}
      <header
        id="main-header"
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs transition-all"
      >
        {/* Row 1 — Logo · Search · Quick Actions */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-20 gap-3 sm:gap-4">
            {/* Mobile Menu Trigger */}
            <div className="flex items-center lg:hidden shrink-0">
              <button
                id="mobile-menu-toggle-btn"
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
              <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-black shadow-md shadow-teal-600/30 group-hover:bg-teal-700 transition-all shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="hidden sm:block">
                <div className="font-extrabold text-xl tracking-tight text-slate-950 flex items-center gap-1 whitespace-nowrap">
                  CuraQuip <span className="text-teal-700 text-sm font-semibold">Medical</span>
                </div>
                <div className="text-[10px] text-slate-500 font-medium tracking-wide uppercase whitespace-nowrap">
                  Sales &amp; Hospital Equipment Rentals
                </div>
              </div>
            </Link>

            {/* Desktop Search Bar with Autocomplete — flexes to fill the row */}
            <div ref={searchRef} className="hidden md:block relative flex-1 min-w-0 max-w-2xl mx-auto">
              <form onSubmit={handleSearchSubmit}>
                <div className="relative">
                  <input
                    id="desktop-search-input"
                    type="search"
                    placeholder="Search beds, oxygen, wheelchairs..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setIsSearchOpen(true);
                    }}
                    onFocus={() => setIsSearchOpen(true)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-100/80 border border-slate-200 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 text-xs text-slate-900 transition-all outline-hidden"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </form>

              {/* Autocomplete Dropdown */}
              {isSearchOpen && searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1">
                  <div className="p-3 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-semibold bg-slate-50">
                    <span>SUGGESTED EQUIPMENT</span>
                    <span>{searchResults.length} results</span>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {searchResults.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        No equipment found for &ldquo;{searchQuery}&rdquo;. Try another term.
                      </div>
                    ) : (
                      searchResults.map((item) => {
                        const img = item.images.find((i) => i.isPrimary) || item.images[0];
                        return (
                          <Link
                            key={item.id}
                            href={`/product/${item.slug}`}
                            onClick={() => setIsSearchOpen(false)}
                            className="flex items-center gap-3 p-3 hover:bg-teal-50/60 border-b border-slate-100 last:border-0 transition-colors"
                          >
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <Image
                                src={img?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=200&q=80'}
                                alt={item.name}
                                fill
                                className="object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2">
                                <span>{item.brand}</span>
                                <span>•</span>
                                <span className="font-semibold text-teal-800">
                                  {item.rental.enabled
                                    ? `Rent from ₹${(item.rental.monthly || 1500).toLocaleString('en-IN')}/mo`
                                    : `Buy: ₹${item.purchase.salePrice.toLocaleString('en-IN')}`}
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  <Link
                    href={`/search?q=${encodeURIComponent(searchQuery)}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="block p-3 text-center text-xs font-bold text-teal-700 hover:text-teal-800 bg-slate-50 border-t border-slate-100"
                  >
                    View all results for &ldquo;{searchQuery}&rdquo; →
                  </Link>
                </div>
              )}
            </div>

            {/* Right Quick Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto md:ml-0">
              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2.5 rounded-xl text-slate-700 hover:text-teal-700 hover:bg-slate-100 transition-colors"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Compare Button */}
              <Link
                href="/compare"
                id="header-compare-btn"
                className="relative p-2.5 rounded-xl text-slate-700 hover:text-teal-700 hover:bg-slate-100 transition-colors"
                title="Product Comparison"
              >
                <Scale className="w-5 h-5" />
                {compareList.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {compareList.length}
                  </span>
                )}
              </Link>

              {/* Wishlist Button */}
              <Link
                href="/wishlist"
                id="header-wishlist-btn"
                className="relative p-2.5 rounded-xl text-slate-700 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                title="Saved Equipment"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              {/* Cart Drawer Trigger */}
              <button
                id="header-cart-btn"
                type="button"
                onClick={() => setIsCartDrawerOpen(true)}
                className="relative p-2.5 rounded-xl text-slate-700 hover:text-teal-700 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
                title="View Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-teal-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Account Dropdown */}
              <div className="relative" ref={accountRef}>
                <button
                  id="header-account-btn"
                  type="button"
                  onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 text-xs font-bold shrink-0">
                    {user?.name ? user.name.charAt(0) : <User className="w-4 h-4" />}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[90px]">
                      {user ? user.name.split(' ')[0] : 'Sign In'}
                    </div>
                    <div className="text-[10px] font-semibold text-teal-800">{role}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block shrink-0" />
                </button>

                {/* Account Menu */}
                {isAccountMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="p-3 border-b border-slate-100 mb-1">
                      <div className="text-xs font-bold text-slate-900 truncate">{user?.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                      <div className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                        Active Role: {role}
                      </div>
                    </div>

                    <Link
                      href="/account"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-teal-700 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-400" /> Customer Account Dashboard
                    </Link>
                    <Link
                      href="/account/orders"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-teal-700 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <Layers className="w-4 h-4 text-slate-400" /> Order History
                    </Link>
                    <Link
                      href="/account/rentals"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-teal-700 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-slate-400" /> Active Equipment Rentals
                    </Link>
                    <Link
                      href="/repair"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-teal-700 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <Wrench className="w-4 h-4 text-slate-400" /> Book / Track Repair Request
                    </Link>

                    {/* Authentication and Admin Navigation */}
                    <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
                      <Link
                        href="/auth/signin"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:text-teal-700 hover:bg-slate-50 rounded-xl transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400" /> Sign In / Switch Account
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>

                      <Link
                        href="/admin"
                        onClick={() => {
                          loginAs('ADMIN');
                          setIsAccountMenuOpen(false);
                        }}
                        className="flex items-center justify-between px-3 py-2.5 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors shadow-xs"
                      >
                        <span className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-teal-400" /> Admin Console &amp; Repairs
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </div>

                    <div className="pt-2 mt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setIsAccountMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2 — Desktop Primary Navigation (own row: no competition for space) */}
        <div className="hidden lg:block border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1 h-12">
              <Link href="/shop" className={navLinkClass}>
                All Equipment
              </Link>

              {/* Categories Mega Menu Trigger */}
              <div
                className="relative"
                onMouseEnter={() => setIsMegaMenuOpen(true)}
                onMouseLeave={() => setIsMegaMenuOpen(false)}
              >
                <button
                  id="categories-mega-menu-trigger"
                  type="button"
                  className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-teal-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1 whitespace-nowrap"
                >
                  Categories <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {/* Mega Menu Dropdown */}
                {isMegaMenuOpen && (
                  <div className="absolute top-full left-0 w-[680px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 grid grid-cols-3 gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
                    {categories.slice(0, 9).map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}`}
                        onClick={() => setIsMegaMenuOpen(false)}
                        className="group/item flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50/70 border border-transparent hover:border-teal-100 transition-all"
                      >
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <Image
                            src={cat.image}
                            alt={cat.name}
                            fill
                            className="object-cover group-hover/item:scale-110 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 group-hover/item:text-teal-900 truncate">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {cat.productCount} models
                          </div>
                        </div>
                      </Link>
                    ))}
                    <div className="col-span-3 pt-3 mt-1 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">All equipment sanitized &amp; calibrated</span>
                      <Link
                        href="/shop"
                        onClick={() => setIsMegaMenuOpen(false)}
                        className="font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                      >
                        Browse All Categories ({categories.length}) <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/shop?type=rental"
                className="px-3 py-2 text-sm font-semibold text-teal-800 bg-teal-50/70 hover:bg-teal-100/70 rounded-lg transition-colors flex items-center gap-1 border border-teal-200/60 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Rent Equipment
              </Link>

              <Link
                href="/repair"
                className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-teal-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5 text-teal-700" /> Repair &amp; Service
              </Link>

              <span className="w-px h-5 bg-slate-200 mx-1.5" aria-hidden="true" />

              <Link href="/about" className={navLinkClass}>
                About Us
              </Link>

              <Link href="/blog" className={navLinkClass}>
                Guides
              </Link>

              <Link href="/contact" className={navLinkClass}>
                Contact
              </Link>

              {/* Emergency helpline pinned to the far right of the nav row */}
              {settings?.emergencyPhone && (
                <a
                  href={`tel:${settings.emergencyPhone}`}
                  className="ml-auto hidden xl:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-800 hover:text-teal-900 whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" /> {settings.emergencyPhone}
                </a>
              )}
            </nav>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 animate-in slide-in-from-top-4 max-h-[calc(100vh-5rem)] overflow-y-auto">
            {/* Mobile Search */}
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <input
                  type="search"
                  placeholder="Search hospital beds, oxygen, CPAP..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-900 outline-hidden"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </form>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <Link
                href="/shop"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200"
              >
                All Equipment
              </Link>
              <Link
                href="/shop?type=rental"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200"
              >
                Rentals Catalog
              </Link>
              <Link
                href="/repair"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 rounded-xl bg-teal-800 text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" /> Book Repair
              </Link>
              <Link
                href="/compare"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800"
              >
                Compare ({compareList.length})
              </Link>
              <Link
                href="/wishlist"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800"
              >
                Wishlist ({wishlist.length})
              </Link>
            </div>

            {/* Mobile Categories list */}
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Popular Categories
              </div>
              <div className="space-y-1">
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span>{cat.name}</span>
                    <span className="text-slate-500">{cat.productCount}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/admin"
                onClick={() => {
                  loginAs('ADMIN');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold text-center flex items-center justify-center gap-2"
              >
                <Building2 className="w-4 h-4 text-teal-400" /> Go to Admin Dashboard
              </Link>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
                <Link href="/about" onClick={() => setIsMobileMenuOpen(false)}>About</Link>
                <Link href="/faq" onClick={() => setIsMobileMenuOpen(false)}>FAQs</Link>
                <Link href="/blog" onClick={() => setIsMobileMenuOpen(false)}>Care Guides</Link>
                <Link href="/contact" onClick={() => setIsMobileMenuOpen(false)}>Contact</Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Slide-over Cart Drawer */}
      <CartDrawer />
    </>
  );
}
