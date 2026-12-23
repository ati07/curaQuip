'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import NotificationBell from './NotificationBell';
import WebActivityBell from './WebActivityBell';
import FaviconNotifier from '@/components/admin/FaviconNotifier';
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
  PhoneCall,
  Radio,
  BarChart2,
  FileBarChart2,
  Activity,
  Bot,
  Link2,
  Store,
  TrendingUp,
  MessageSquare,
  Eye,
  Search,
  Globe,
  Swords,
  ArrowUpRight,
  GitCompare,
  Map,
} from 'lucide-react';

const NAV_GROUPS: {
  section: string;
  items: { href: string; label: string; icon: React.ElementType; exact?: boolean; adminOnly?: boolean }[];
}[] = [
  {
    section: 'Operations',
    items: [
      { href: '/admin', label: 'Executive Overview', icon: LayoutDashboard, exact: true },
      { href: '/admin/orders', label: 'Sales', icon: ShoppingBag },
      { href: '/admin/rentals', label: 'Rental Operations', icon: Sparkles },
      { href: '/admin/repairs', label: 'Repairs & Servicing', icon: Wrench },
      { href: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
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
      { href: '/admin/repair-gallery', label: 'Repair Gallery', icon: Wrench },
      { href: '/admin/marquee', label: 'Marquee Strip', icon: Radio },
      { href: '/admin/faqs', label: 'FAQ Manager', icon: HelpCircle },
      { href: '/admin/homepage', label: 'Homepage Sections', icon: Home },
    ],
  },
  {
    section: 'Sales & Marketing',
    items: [
      { href: '/admin/analytics', label: 'Lead Analytics', icon: BarChart2 },
      { href: '/admin/payments', label: 'Payments', icon: CreditCard },
      { href: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
      { href: '/admin/callback-requests', label: 'Callback Requests', icon: PhoneCall },
      { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
      { href: '/admin/promotions', label: 'Promotions', icon: Megaphone },
      { href: '/admin/gbp-agent', label: 'GBP AI Agent', icon: Bot },
      { href: '/admin/backlinks', label: 'Backlink Builder', icon: Link2 },
      { href: '/admin/dealers', label: 'Dealer Campaign', icon: Store },
    ],
  },
  {
    section: 'SEO Intelligence',
    items: [
      { href: '/admin/seo', label: 'SEO Overview', icon: TrendingUp, exact: true },
      { href: '/admin/seo/pages', label: 'Pages', icon: Globe },
      { href: '/admin/seo/ai-visibility', label: 'AI Visibility', icon: Eye },
      { href: '/admin/seo/ai-prompts', label: 'AI Prompts', icon: MessageSquare },
      { href: '/admin/seo/prompt-research', label: 'Prompt Research', icon: Search },
      { href: '/admin/seo/competitors', label: 'Competitors', icon: Swords },
      { href: '/admin/seo/backlinks', label: 'Backlinks', icon: ArrowUpRight },
      { href: '/admin/seo/link-comparison', label: 'Link Comparison', icon: GitCompare },
      { href: '/admin/seo/traffic-sources', label: 'Traffic Sources', icon: Map },
      { href: '/admin/seo/settings', label: 'SEO Settings', icon: Settings },
    ],
  },
  {
    section: 'People & System',
    items: [
      { href: '/admin/followups', label: 'Follow-up Directory', icon: UserCog },
      { href: '/admin/customers', label: 'Customer Directory', icon: Users },
      { href: '/admin/users', label: 'Staff & Roles', icon: UserCog, adminOnly: true },
      { href: '/admin/logs', label: 'Activity Logs', icon: Activity, adminOnly: true },
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, role, logout } = useAuth();
  const initials = user?.name
    ? user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : 'CQ';

  // STAFF don't manage roles — hide admin-only destinations.
  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.adminOnly || role === 'ADMIN'),
  })).filter((g) => g.items.length > 0);
  const allNavItems = visibleGroups.flatMap((g) => g.items);

  return (
    <div className="min-h-screen flex bg-slate-900 text-slate-100 print:block print:bg-white">
      <FaviconNotifier />
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 border-r border-slate-800 flex-col justify-between shrink-0 hidden md:flex h-screen sticky top-0 print:hidden">
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Admin Brand */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <Link href="/admin" className="flex flex-col gap-2 w-full" aria-label="Zimedcare Admin Console">
              <span className="block w-full">
                <Image src="/white-logo.png" alt="Zimedcare" width={242} height={66} className="w-full h-auto" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
                Admin Console
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-4 overflow-y-auto">
            {visibleGroups.map((group) => (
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
              {initials}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-white truncate">{user?.name ?? 'Staff'}</div>
              <div className="text-[10px] text-slate-400 truncate">{user?.email ?? ''}</div>
            </div>
          </div>

          <Link
            href="/"
            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 border border-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Customer Store
          </Link>
          <button
            type="button"
            onClick={() => logout('/auth/signin')}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 border border-rose-500/20 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-900 print:bg-white">
        {/* Top Header Bar */}
        <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-4">
            <div className="md:hidden flex items-center gap-2">
              <span className="font-black text-sm text-teal-400">CQ Admin</span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-3.5 h-3.5" /> Hospital Equipment Fleet Active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <WebActivityBell />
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
        <div className="md:hidden flex overflow-x-auto bg-slate-950 border-b border-slate-800 p-2 gap-1 text-xs print:hidden">
          {allNavItems.map((item) => {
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
