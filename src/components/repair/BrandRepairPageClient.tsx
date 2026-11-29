'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { RepairGalleryItem, RepairPriority, RepairRequest } from '@/types';
import { RepairGalleryService, RepairService } from '@/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { gaEvent } from '@/lib/analytics';
import { BrandRepairData } from '@/data/brandRepairInfo';
import {
  Wrench,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  PhoneCall,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Tag,
} from 'lucide-react';

// ─── Repair Gallery Viewer ─────────────────────────────────────────────────────

function RepairGalleryViewer({ brand, items }: { brand: string; items: RepairGalleryItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const thumbnailsRef = useRef<HTMLDivElement>(null);

  const active = items[activeIndex];

  useEffect(() => {
    if (!isAutoPlaying || items.length <= 1) return;
    intervalRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isAutoPlaying, items.length]);

  useEffect(() => {
    const container = thumbnailsRef.current;
    if (!container) return;
    const thumb = container.children[activeIndex] as HTMLElement | undefined;
    if (thumb) thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeIndex]);

  const goTo = (i: number) => { setActiveIndex(i); setIsAutoPlaying(false); };
  const prev = () => { setActiveIndex((i) => (i - 1 + items.length) % items.length); setIsAutoPlaying(false); };
  const next = () => { setActiveIndex((i) => (i + 1) % items.length); setIsAutoPlaying(false); };

  if (!active) return null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Viewer header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-teal-100 flex items-center justify-center">
            <Wrench className="w-3.5 h-3.5 text-teal-700" />
          </div>
          <span className="text-sm font-bold text-slate-900">{brand} — Repair Work Gallery</span>
          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
            {items.length} photo{items.length !== 1 ? 's' : ''}
          </span>
        </div>
        <Link
          href="/repair"
          className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-100"
        >
          ← All Brands
        </Link>
      </div>

      {/* Main split panel: image left, description right */}
      <div className="flex flex-col lg:flex-row">
        {/* Left: large image */}
        <div
          className="lg:w-3/5 relative bg-slate-900 aspect-4/3 lg:aspect-auto lg:min-h-[420px]"
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(items.length > 1)}
        >
          {active.imageUrl ? (
            <Image
              key={active.id}
              src={active.imageUrl}
              alt={active.altText || active.title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover transition-opacity duration-300"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-slate-700">
              <Wrench className="w-20 h-20" />
            </div>
          )}

          {/* Prev / Next */}
          {items.length > 1 && (
            <>
              <button type="button" onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center transition-all" aria-label="Previous">
                <ChevronLeft className="w-4 h-4 text-slate-700" />
              </button>
              <button type="button" onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center transition-all" aria-label="Next">
                <ChevronRight className="w-4 h-4 text-slate-700" />
              </button>
            </>
          )}

          {/* Dot indicators */}
          {items.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
              {items.map((_, i) => (
                <button key={i} type="button" onClick={() => goTo(i)}
                  className={`h-1.5 rounded-full transition-all ${i === activeIndex ? 'bg-teal-400 w-4' : 'bg-white/50 w-1.5'}`}
                  aria-label={`Go to photo ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right: title + description */}
        <div className="lg:w-2/5 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="text-[11px] font-bold text-teal-700 uppercase tracking-wider">{brand} Repair Work</div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{active.title}</h2>
            {active.description && (
              <p className="text-sm text-slate-600 leading-relaxed">{active.description}</p>
            )}
            <div className="flex items-start gap-2 p-3 rounded-xl bg-teal-50 border border-teal-100">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <p className="text-xs text-teal-800">ISO-certified biomedical engineer. All repairs tested before handover.</p>
            </div>
          </div>
          <a
            href="#repair-form"
            className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-sm transition-colors"
          >
            <Wrench className="w-4 h-4" /> Book a Repair for {brand} <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Thumbnails strip */}
      <div className="border-t border-slate-100 px-4 py-4 bg-slate-50">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {activeIndex + 1} / {items.length} — {active.title}
          </span>
          {items.length > 1 && (
            <button type="button" onClick={() => setIsAutoPlaying((p) => !p)}
              className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-teal-700 transition-colors px-2.5 py-1 rounded-lg hover:bg-teal-50"
            >
              {isAutoPlaying ? <><Pause className="w-3 h-3" /> Auto</> : <><Play className="w-3 h-3" /> Auto</>}
            </button>
          )}
        </div>
        <div ref={thumbnailsRef} className="flex gap-2.5 overflow-x-auto pb-1">
          {items.map((item, i) => (
            <button key={item.id} type="button" onClick={() => goTo(i)}
              className={`shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all ${
                i === activeIndex ? 'border-teal-500 shadow-sm shadow-teal-200' : 'border-slate-200 hover:border-slate-400 opacity-60 hover:opacity-100'
              }`}
            >
              {item.imageUrl ? (
                <div className="relative w-full h-full bg-slate-200">
                  <Image src={item.imageUrl} alt={item.altText || item.title} fill sizes="80px" className="object-cover" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                  <Wrench className="w-5 h-5 text-slate-300" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Repair Form (same logic as RepairPageClient, pre-filled with brand) ───────

function RepairForm({ brand: initialBrand }: { brand: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [equipmentType, setEquipmentType] = useState('Oxygen Concentrator (5L / 10L)');
  const [brand, setBrand] = useState(initialBrand);
  const [modelOrSerial, setModelOrSerial] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<RepairPriority>('Urgent (Same-Day)');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<RepairRequest | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerEmail(user.email || '');
    setCustomerName((prev) => prev || user.name || '');
    setCustomerPhone((prev) => prev || user.phone || '');
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to book a repair request', 'error');
      router.push(`/auth/signin?redirect=/repair/brand/${encodeURIComponent(initialBrand)}`);
      return;
    }
    setSubmitting(true);
    try {
      const newReq = await RepairService.create({
        customerName,
        customerPhone,
        customerEmail,
        address,
        city,
        equipmentType,
        brand: brand || initialBrand,
        modelOrSerial: modelOrSerial || undefined,
        issueDescription,
        priority,
        serviceType: 'Doorstep Inspection',
      });
      setSubmittedTicket(newReq);
      gaEvent('repair_booking_submit', {
        ticket_number: newReq.ticketNumber,
        equipment_type: equipmentType,
        service_type: 'Doorstep Inspection',
        city,
      });
      showToast(`Repair Ticket Created: ${newReq.ticketNumber}`, 'success');
    } catch {
      showToast('Error creating repair request. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Form card */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6 pb-6 border-b border-slate-100">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Schedule Biomedical Service or Doorstep Repair
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Fill in your equipment details and an ISO-certified biomedical engineer will be dispatched.
          </p>
        </div>

        {submittedTicket ? (
          <div className="p-6 rounded-2xl bg-teal-50 border border-teal-200 space-y-3">
            <div className="flex items-center gap-2 text-teal-900 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-teal-800" />
              <span>Repair Request Confirmed! Ticket #{submittedTicket.ticketNumber}</span>
            </div>
            <p className="text-xs text-teal-800 leading-relaxed">
              Your biomedical service request has been logged. Our operations desk has notified nearby biomedical
              technicians in {submittedTicket.city}. You will receive an SMS and WhatsApp confirmation shortly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/repair?tab=track"
                className="py-2 px-4 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
              >
                Track Ticket #{submittedTicket.ticketNumber} →
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedTicket(null)}
                className="py-2 px-4 rounded-xl bg-white border border-teal-300 text-teal-900 font-bold text-xs hover:bg-teal-50 transition-colors"
              >
                Book Another Equipment
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                1. Equipment &amp; Problem Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Equipment Category</label>
                  <select value={equipmentType} onChange={(e) => setEquipmentType(e.target.value)} className={inputClass}>
                    <option value="Oxygen Concentrator 5L">Oxygen Concentrator 5L</option>
                    <option value="Oxygen Concentrator 10L">Oxygen Concentrator 10L</option>
                    <option value="Electric ICU Bed / Hospital Bed">Electric ICU Bed / Hospital Bed</option>
                    <option value="CPAP / BiPAP Machine">CPAP / BiPAP Machine</option>
                    <option value="Electric / Manual Wheelchair">Electric / Manual Wheelchair</option>
                    <option value="Patient Monitor (Multi-parameter)">Patient Monitor (Multi-parameter)</option>
                    <option value="Portable Ventilator / HFNC">Portable Ventilator / HFNC</option>
                    <option value="Suction Machine">Suction Machine</option>
                    <option value="Syringe / Infusion Pump">Syringe / Infusion Pump</option>
                    <option value="Other Medical Equipment">Other Medical Equipment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Brand / Manufacturer</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Philips, ResMed, Paramount"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Model Name or Serial Number (Optional)
                </label>
                <input
                  type="text"
                  value={modelOrSerial}
                  onChange={(e) => setModelOrSerial(e.target.value)}
                  placeholder="e.g. EverFlo 5L • SN: PH-2024-991"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Describe Fault / Symptoms</label>
                <textarea
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="e.g. Oxygen purity alarm blinking yellow, low pressure, motor not turning on..."
                  className={inputClass}
                />
              </div>
              {/* <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Priority</label>
                <div className="flex flex-wrap gap-2">
                  {(['Standard (24-48 hrs)', 'Urgent (Same-Day)', 'Critical ICU (2 Hours)'] as RepairPriority[]).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={`py-2 px-4 rounded-xl text-xs font-bold border transition-colors ${
                          priority === p
                            ? 'bg-teal-800 border-teal-800 text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-teal-400'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              </div> */}
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                2. Contact &amp; Delivery Location
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Contact Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Malhotra"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    readOnly={!!user}
                    placeholder="name@email.com"
                    className={`${inputClass} ${user ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  />
                  {user && (
                    <p className="text-[11px] text-slate-400 mt-1">Ticket will be saved to your account.</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Address Line</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat No, Apartment, Street name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bangalore"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              {!user && (
                <div className="mb-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Please{' '}
                    <Link
                      href={`/auth/signin?redirect=/repair/brand/${encodeURIComponent(initialBrand)}`}
                      className="font-bold underline hover:text-amber-900"
                    >
                      sign in
                    </Link>{' '}
                    to book a repair request and track its status.
                  </span>
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-teal-800 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-900/20 transition-all"
              >
                {submitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Wrench className="w-4 h-4" />
                    <span>Submit Repair Request &amp; Dispatch Engineer</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-center text-slate-400 mt-2">
                No upfront payment required. Diagnosis quote approved by you before any repairs.
              </p>
            </div>
          </form>
        )}
      </div>

      {/* Sidebar */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>The Zimedcare Repair Guarantee</span>
          </div>
          <div className="space-y-3 text-xs text-slate-600">
            {[
              { title: '100% Genuine OEM Spares:', body: 'Direct sourced molecular sieves, LINAK actuators, and sensors.' },
              { title: 'NABL Calibrated Test Rigs:', body: 'Digital flow meters, water-column manometers, and electrical safety analyzers.' },
              { title: 'Loaner Machine Guarantee:', body: 'If workshop repair exceeds 24 hours, a substitute unit is deployed for continuous therapy.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0 mt-0.5" />
                <div><strong className="text-slate-900">{item.title}</strong> {item.body}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-teal-800 to-teal-900 rounded-3xl p-6 text-white space-y-3">
          <div className="text-xs font-bold text-teal-300 uppercase tracking-wider">Emergency Helpline</div>
          <a
            href="tel:+917977336546"
            onClick={() => gaEvent('phone_click', { source: 'brand_repair_sidebar', brand })}
            className="flex items-center gap-2 text-xl font-black hover:text-teal-200 transition-colors"
          >
            <PhoneCall className="w-5 h-5 text-teal-300" /> +91 7977336546
          </a>
          <p className="text-xs text-teal-200">24/7 for oxygen concentrators, ventilators &amp; ICU beds</p>
          <a
            href="https://wa.me/917977336546"
            target="_blank"
            rel="nofollow noopener noreferrer"
            onClick={() => gaEvent('whatsapp_click', { source: 'brand_repair_sidebar', brand })}
            className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-500 font-bold text-xs transition-colors mt-1"
          >
            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Tech Support
          </a>
        </div>
      </div>
    </div>
  );
}

interface BrandProduct { name: string; slug: string; }

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function BrandRepairPageClient({
  brand,
  brandInfo,
  brandProducts,
}: {
  brand: string;
  brandInfo: BrandRepairData;
  brandProducts: BrandProduct[];
}) {
  const [galleryItems, setGalleryItems] = useState<RepairGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const items = await RepairGalleryService.getByBrand(brand);
        setGalleryItems(items);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [brand]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb / page header */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-2 text-xs text-slate-500">
            <Link href="/repair" className="hover:text-teal-700 font-medium transition-colors">
              Repair &amp; Service
            </Link>
            <span>/</span>
            <span className="font-bold text-slate-900">{brand}</span>
          </div>
        </div>

        {/* Repair Gallery Viewer */}
        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">Multi-Brand Expertise</div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {brand} Medical Equipment — Repair &amp; Service
              </h1>
              <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
                {brandInfo.description}
              </p>
              {brandInfo.equipmentCategories.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {brandInfo.equipmentCategories.map((cat) => (
                    <span key={cat} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-xs font-semibold text-teal-800">
                      <Tag className="w-3 h-3" /> {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-slate-400">
                  <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-medium">Loading {brand} repair gallery...</span>
                </div>
              </div>
            ) : galleryItems.length > 0 ? (
              <RepairGalleryViewer brand={brand} items={galleryItems} />
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
                <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">Repair gallery coming soon for {brand}</p>
                <p className="text-xs text-slate-500">
                  We service all {brand} equipment.{' '}
                  <a href="#repair-form" className="text-teal-700 font-bold hover:underline">
                    Book a repair below
                  </a>{' '}
                  for a free doorstep diagnosis.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Models we service */}
        {(brandProducts.length > 0 || brandInfo.commonModels.length > 0) && (
          <section className="py-10 sm:py-14 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">Equipment We Service</div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-6">
                {brand} Models Serviced by Zimedcare
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {brandProducts.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/product/${p.slug}`}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-400 hover:shadow-sm transition-all group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center shrink-0">
                      <Wrench className="w-4 h-4 text-teal-700" />
                    </div>
                    <span className="text-sm font-semibold text-slate-800 group-hover:text-teal-800 transition-colors">
                      {p.name}
                    </span>
                  </Link>
                ))}
                {brandInfo.commonModels
                  .filter((m) => !brandProducts.some((p) => p.name.toLowerCase().includes(m.toLowerCase().split(' ')[0])))
                  .map((model) => (
                    <div
                      key={model}
                      className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                        <Wrench className="w-4 h-4 text-slate-500" />
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{model}</span>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        {/* Common Faults */}
        {brandInfo.commonFaults.length > 0 && (
          <section className="py-10 sm:py-14 bg-slate-50 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">Diagnostic Reference</div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-6">
                Common {brand} Equipment Faults We Repair
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {brandInfo.commonFaults.map((fault) => (
                  <div
                    key={fault}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200"
                  >
                    <AlertCircle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-700">{fault}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-4">
                Not listed? Our engineers diagnose all {brand} equipment faults.{' '}
                <a href="#repair-form" className="text-teal-700 font-bold hover:underline">
                  Book a free on-site check →
                </a>
              </p>
            </div>
          </section>
        )}

        {/* FAQs */}
        {brandInfo.faqs.length > 0 && (
          <section className="py-10 sm:py-14 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">Common Questions</div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-6">
                {brand} Repair FAQ
              </h2>
              <div className="max-w-3xl space-y-2">
                {brandInfo.faqs.map((faq, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left"
                    >
                      <span className="text-sm font-bold text-slate-900">{faq.question}</span>
                      {openFaq === i
                        ? <ChevronUp className="w-4 h-4 text-teal-700 shrink-0" />
                        : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      }
                    </button>
                    {openFaq === i && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Repair Form */}
        <section id="repair-form" className="py-10 sm:py-14 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">Book a Visit</div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Schedule a {brand} Repair or Maintenance Visit
              </h2>
              <p className="text-sm text-slate-500 mt-2">
                ISO-certified biomedical engineers dispatched to your location. No upfront payment required.
              </p>
            </div>
            <RepairForm brand={brand} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
