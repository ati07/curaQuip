'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ShieldCheck,
  Truck,
  Wrench,
  PhoneCall,
  Mail,
  MapPin,
  CheckCircle2,
  ArrowRight,
  HeartHandshake,
  Phone,
  Lock,
  FileText,
} from 'lucide-react';
import { COMPANY, WORKSHOP_LOCATIONS } from '@/lib/company';
import { CITIES } from '@/data/cities';
import { useToast } from '@/context/ToastContext';
import { CategoryService } from '@/services';
import { gaEvent, logCallClick } from '@/lib/analytics';
import type { Category } from '@/types';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    CategoryService.getAll()
      .then((cats) => setCategories(cats.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder)))
      .catch(() => {/* silently degrade — links fall back to /shop */});
  }, []);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      gaEvent('newsletter_signup', {});
      showToast('Thank you for subscribing to Zimedcare Care Updates!', 'success');
      setEmail('');
    }
  };

  return (
    <footer id="main-footer" className="bg-slate-950 text-slate-300 border-t border-slate-800">
      {/* Trust Badges Banner */}
      <div className="border-b border-slate-800/80 bg-slate-900/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">7-Stage Sterilization</div>
              <p className="text-xs text-slate-400 mt-0.5">
                Hospital-grade virucidal disinfection with sealed disposables for each patient.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Express 2-Hour Delivery</div>
              <p className="text-xs text-slate-400 mt-0.5">
                Doorstep dispatch in metro cities with complete technician assembly &amp; demo.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Zero Maintenance Liability</div>
              <p className="text-xs text-slate-400 mt-0.5">
                Complimentary servicing, emergency calibration checks, and instant swaps.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">24/7 Clinical Hotline</div>
              <p className="text-xs text-slate-400 mt-0.5">
                Biomedical engineer on standby for critical care equipment and oxygen setups.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Company Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link
              href="/"
              className="inline-flex w-max items-center"
              aria-label="Zimedcare — home"
            >
              <Image src="/white-logo.png" alt="Zimedcare" width={310} height={84} className="h-20 w-auto" />
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Zimedcare Medical is India&apos;s trusted platform for purchasing and renting hospital-grade medical
              equipment. Empowering home recovery, post-surgical care, and ICU rehabilitation with biomedical
              integrity.
            </p>

            <div className="space-y-2 pt-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{WORKSHOP_LOCATIONS[0].address}</span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-teal-400 shrink-0" />
                <span>24/7 Support &amp; Emergency: {COMPANY.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{COMPANY.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                <span>GSTIN: <span className="font-mono font-semibold text-slate-300">{COMPANY.gstIn}</span></span>
              </div>
            </div>
          </div>

          {/* Equipment Categories — loaded from DB so links are always valid */}
          <div>
            <div className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Medical Equipment
            </div>
            <ul className="space-y-2.5 text-xs text-slate-400">
              {categories.length > 0 ? (
                categories.slice(0, 8).map((cat) => (
                  <li key={cat.slug}>
                    <Link href={`/category/${cat.slug}`} className="hover:text-teal-400 transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/shop" className="hover:text-teal-400 transition-colors">
                    Browse All Equipment →
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Quick Links & Services */}
          <div>
            <div className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Rentals &amp; Support
            </div>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/shop?type=rental" className="hover:text-teal-400 transition-colors">
                  How Rentals Work
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-teal-400 transition-colors">
                  About Zimedcare Medical
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-teal-400 transition-colors">
                  Patient Care &amp; Rehab Guides
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-teal-400 transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-teal-400 transition-colors">
                  Contact Our Medical Team
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-teal-400 transition-colors">
                  Customer Portal &amp; Orders
                </Link>
              </li>
              <li className="pt-3 mt-1 border-t border-slate-800/60">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Service Cities</span>
              </li>
              {CITIES.map((city) => (
                <li key={city.slug}>
                  <Link href={`/location/${city.slug}`} className="hover:text-teal-400 transition-colors">
                    Medical Equipment in {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Newsletter */}
          <div>
            <div className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Care Bulletin
            </div>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              Get clinical guides on post-operative recovery, doctor recommendations, and rental discount vouchers.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2 mb-4">
              <div className="relative">
                <label htmlFor="footer-newsletter-email" className="sr-only">Email address</label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  placeholder="Your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-400"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                Subscribe to Guides <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs text-slate-500">
              <div>
                <Link href="/terms" className="hover:text-slate-300">
                  Terms of Service &amp; Rental Agreement
                </Link>
              </div>
              <div>
                <Link href="/privacy" className="hover:text-slate-300">
                  Patient Privacy &amp; Data Security
                </Link>
              </div>
              <div>
                <Link href="/shipping" className="hover:text-slate-300">
                  Delivery &amp; Installation Protocol
                </Link>
              </div>
              <div>
                <Link href="/returns" className="hover:text-slate-300">
                  Return, Exchange &amp; Deposit Refund
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Workshop Locations */}
        <div className="pt-10 mt-10 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider mb-6">
            <MapPin className="w-4 h-4 text-teal-400" />
            3 Physical Workshop Locations in India
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {WORKSHOP_LOCATIONS.map((loc) => (
              <div key={loc.city} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/location/${loc.city.toLowerCase()}`}
                    className="text-sm font-bold text-white hover:text-teal-400 transition-colors"
                  >
                    {loc.city}
                  </Link>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-400 border border-teal-500/20">
                    {loc.badge}
                  </span>
                </div>
                <div className="text-xs text-teal-400 font-semibold">{loc.area}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{loc.address}</p>
                <a
                  href={`tel:${loc.phone.replace(/[^0-9+]/g, '')}`}
                  onClick={() => logCallClick('footer')}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-teal-400 transition-colors"
                >
                  <Phone className="w-3 h-3" /> {loc.phone}
                </a>
                <div className="flex gap-3 pt-1">
                  <Link
                    href={`/location/${loc.city.toLowerCase()}/rent`}
                    className="text-xs text-teal-400/70 hover:text-teal-400 transition-colors"
                  >
                    Rent →
                  </Link>
                  <Link
                    href={`/location/${loc.city.toLowerCase()}/repair`}
                    className="text-xs text-teal-400/70 hover:text-teal-400 transition-colors"
                  >
                    Repair →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-10 mt-10 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-teal-500" />
            <span>&copy; {new Date().getFullYear()} Zimedcare Medical. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> GSTIN: <span className="font-mono">{COMPANY.gstIn}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> ISO 13485:2016 Certified
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> CDSCO Registered
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              <span>Payments secured by <span className="font-semibold text-blue-400">Razorpay</span></span>
            </span>
            <span>•</span>
            <Link href="/admin" rel="nofollow" className="font-bold text-slate-400 hover:text-white">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
