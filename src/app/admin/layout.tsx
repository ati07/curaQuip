'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  LayoutDashboard,
  Package,
  Sparkles,
  ShoppingBag,
  Wrench,
  Users,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  Layers,
  Tag,
  FileText,
  Image as ImageIcon,
  HelpCircle,
  Home,
  CreditCard,
  Inbox,
  Ticket,
  Megaphone,
  Settings,
  UserCog,
  Sun,
  Moon,
} from 'lucide-react';

const NAV_GROUPS: {
  section: string;
  items: { href: string; label: string; icon: React.ElementType; exact?: boolean }[];
}[] = [
  {
    section: 'Operations',
    items: [
      { href: '/admin', label: 'Executive Overview', icon: LayoutDashboard, exact: true },
      { href: '/admin/orders', label: 'Patient Orders', icon: ShoppingBag },
      { href: '/admin/rentals', label: 'Rental Operations', icon: Sparkles },
      { href: '/admin/repairs', label: 'Repairs & Servicing', icon: Wrench },
      { href: '/admin/inventory', label: 'Fleet & Sanitization', icon: Layers },
    ],
  },
  {
    section: 'Catalog',
    items: [
      { href: '/admin/products', label: 'Products & Equipment', icon: Package },
      { href: '/admin/categories', label: 'Categories', icon: Layers },
      { href: '/admin/brands', label: 'Brands', icon: Tag },
    ],
  },
  {
    section: 'Content',
    items: [
      { href: '/admin/blog', label: 'Blog & Articles', icon: FileText },
      { href: '/admin/banners', label: 'Homepage Banners', icon: ImageIcon },
      { href: '/admin/faqs', label: 'FAQ Manager', icon: HelpCircle },
      { href: '/admin/homepage', label: 'Homepage Sections', icon: Home },
    ],
  },
  {
    section: 'Sales & Marketing',
    items: [
      { href: '/admin/payments', label: 'Payments', icon: CreditCard },
      { href: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
      { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
      { href: '/admin/promotions', label: 'Promotions', icon: Megaphone },
    ],
  },
  {
    section: 'People & System',
    items: [
      { href: '/admin/customers', label: 'Customer Directory', icon: Users },
      { href: '/admin/users', label: 'Staff & Roles', icon: UserCog },
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loginAs } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="cq-admin min-h-screen flex bg-slate-900 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 border-r border-slate-800 flex-col justify-between shrink-0 hidden md:flex h-screen sticky top-0">
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Admin Brand */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center font-black text-sm">
                CQ
              </div>
              <div>
                <div className="font-black text-sm text-white tracking-tight">CuraQuip</div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
                  Admin Console
                </div>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-4 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.section} className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 px-3 py-1">
                  {group.section}
                </div>
                {group.items.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-teal-500/15 text-teal-400 border border-teal-500/30'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* User profile & Return to Store */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-black text-xs flex items-center justify-center">
              AD
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-white truncate">Administrator</div>
              <div className="text-[10px] text-slate-400">admin@curaequip.com</div>
            </div>
          </div>

          <Link
            href="/"
            onClick={() => loginAs('CUSTOMER')}
            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 border border-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Customer Store
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-900">
        {/* Top Header Bar */}
        <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <div className="md:hidden flex items-center gap-2">
              <span className="font-black text-sm text-teal-400">CQ Admin</span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-3.5 h-3.5" /> Hospital Equipment Fleet Active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-800 transition-colors"
            >
              <span>Live Website</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </header>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex overflow-x-auto bg-slate-950 border-b border-slate-800 p-2 gap-1 text-xs">
          {ALL_NAV_ITEMS.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap ${
                  isActive ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Main Body */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
