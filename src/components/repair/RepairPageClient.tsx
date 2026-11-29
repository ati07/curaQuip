'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { RepairRequest, RepairPriority, RepairStatus, RepairTrackingInfo } from '@/types';
import { RepairService, ProductService } from '@/services';
import { gaEvent } from '@/lib/analytics';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  Wrench,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowRight,
  PhoneCall,
  Calendar,
  Sparkles,
  User,
  MapPin,
  FileCheck,
  ChevronRight,
  Truck,
  Zap,
  MessageCircle,
} from 'lucide-react';

function RepairContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const preSelectedCategory = searchParams.get('category');
  const initialTab = searchParams.get('tab') === 'track' ? 'track' : 'book';

  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'book' | 'track'>(initialTab);

  const [equipmentType, setEquipmentType] = useState('Oxygen Concentrator (5L / 10L)');
  const [brand, setBrand] = useState('');
  const [modelOrSerial, setModelOrSerial] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<RepairPriority>('Urgent (Same-Day)');
  const [serviceType] = useState<'Doorstep Inspection' | 'Depot Overhaul' | 'Annual Maintenance (AMC)'>('Doorstep Inspection');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('Flat 402, Green Glen Heights, Bellandur');
  const [city, setCity] = useState('Bangalore');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<RepairRequest | null>(null);

  const [searchTicketQuery, setSearchTicketQuery] = useState('REP-2026-4821');
  const [trackedRequest, setTrackedRequest] = useState<RepairTrackingInfo | null>(null);
  const [trackError, setTrackError] = useState('');
  const [searchingTicket, setSearchingTicket] = useState(false);

  const [brands, setBrands] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      if (preSelectedCategory) setEquipmentType(preSelectedCategory);
      const [defaultReq, brandsData] = await Promise.all([
        RepairService.getByTicket('REP-2026-4821'),
        ProductService.getBrands(),
      ]);
      if (defaultReq) setTrackedRequest(defaultReq);
      setBrands(brandsData);
      setLoading(false);
    }
    load();
  }, [preSelectedCategory]);

  useEffect(() => {
    if (!user) return;
    setCustomerEmail(user.email || '');
    setCustomerName((prev) => prev || user.name || '');
    setCustomerPhone((prev) => prev || user.phone || '');
  }, [user]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to book a repair request', 'error');
      router.push(`/auth/signin?redirect=/repair`);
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
        brand: brand || 'Standard OEM',
        modelOrSerial: modelOrSerial || undefined,
        issueDescription,
        priority,
        serviceType,
      });
      setSubmittedTicket(newReq);
      setTrackedRequest(newReq);
      setSearchTicketQuery(newReq.ticketNumber);
      gaEvent('repair_booking_submit', {
        ticket_number: newReq.ticketNumber,
        equipment_type: equipmentType,
        service_type: serviceType,
        city,
      });
      showToast(`Repair Ticket Created: ${newReq.ticketNumber}`, 'success');
    } catch {
      showToast('Error creating repair request. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    if (!searchTicketQuery.trim()) {
      setTrackError('Please enter a ticket number (e.g. REP-2026-4821)');
      return;
    }
    setSearchingTicket(true);
    try {
      const req = await RepairService.getByTicket(searchTicketQuery.trim());
      if (req) {
        setTrackedRequest(req);
      } else {
        setTrackError(`Ticket "${searchTicketQuery}" not found. Try sample ticket REP-2026-4821`);
      }
    } catch {
      setTrackError('Error finding ticket. Please verify.');
    } finally {
      setSearchingTicket(false);
    }
  };

  const STATUS_STEPS: RepairStatus[] = [
    'Requested',
    'Technician Assigned',
    'In Diagnostic',
    'In Repair',
    'Calibrated & Tested',
    'Completed',
  ];

  const getStepIndex = (status: RepairStatus) => {
    const idx = STATUS_STEPS.indexOf(status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1">
        {/* HERO */}
        {/* <section className="relative bg-gradient-to-b from-slate-950 via-slate-900 to-teal-950 text-white py-14 sm:py-20 overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#14b8a6_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-8 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold backdrop-blur-md">
                  <Wrench className="w-3.5 h-3.5 text-teal-400" />
                  <span>Biomedical Equipment Repair & Annual Maintenance (AMC)</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                  Medical Equipment Repair &{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-400 to-teal-200">
                    Calibration Services
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                  Fast doorstep diagnostic, repair, and ultrasonic sterilization for oxygen concentrators, ICU beds,
                  CPAP/BiPAP, patient monitors, and wheelchairs. Certified biomedical engineers.
                </p>
              </div>

              <div className="lg:col-span-4">
                <div className="bg-slate-900/90 border border-teal-500/30 rounded-3xl p-6 shadow-2xl backdrop-blur-md space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <span className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Emergency Repair
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                      ICU Priority
                    </span>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Doorstep Biomedical Helpline</div>
                    <a
                      href="tel:+917977336546"
                      className="text-xl font-black text-white hover:text-teal-400 transition-colors flex items-center gap-2 mt-1"
                    >
                      <PhoneCall className="w-5 h-5 text-teal-400" />
                      +91 7977336546
                    </a>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Available 24/7 for oxygen concentrators, ventilators & ICU beds
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('book');
                        setPriority('Critical ICU (2 Hours)');
                        window.scrollTo({ top: 400, behavior: 'smooth' });
                      }}
                      className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
                    >
                      <span>Book Emergency Visit</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section> */}

        {/* EMERGENCY REPAIR & RENTAL RESPONSE */}
        <section className="py-16 sm:py-20 bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#14b8a6_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-bold">
                <Zap className="w-3.5 h-3.5" /> 24/7 Emergency Response
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
                Emergency Repair &amp; Rental Response
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
                Medical equipment failure can&apos;t wait. Connect directly with our certified biomedical technicians
                for immediate diagnosis, doorstep repair, or same-day rental delivery.
              </p>
              <a
                href="tel:+917977336546"
                onClick={() => gaEvent('phone_click', { source: 'repair_emergency' })}
                className="inline-flex items-center gap-3 py-4 px-8 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-2xl sm:text-3xl transition-all shadow-2xl shadow-teal-500/30"
              >
                <PhoneCall className="w-7 h-7" /> +91 79773 36546
              </a>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href="#repair-tabs"
                  className="py-3 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm flex items-center gap-2 transition-colors shadow-lg"
                >
                  <Wrench className="w-4 h-4" /> Book Repair Now <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/shop?type=rental"
                  className="py-3 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-bold text-sm flex items-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-teal-400" /> Rent Equipment
                </Link>
                <a
                  href="https://wa.me/917977336546"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  onClick={() => gaEvent('whatsapp_click', { source: 'repair_emergency' })}
                  className="py-3 px-6 rounded-xl bg-green-700 hover:bg-green-600 text-white font-bold text-sm flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Tech
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* REPAIRING ALL LEADING MEDICAL EQUIPMENT */}
        <section className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                Multi-Brand Expertise
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Repairing All Leading Medical Equipment
              </h2>
              <p className="text-sm text-slate-500 mt-3 leading-relaxed">
                Our certified biomedical engineers are trained on the full range of leading brands. Click a brand to
                explore equipment we service.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {brands.map((b) => (
                <Link
                  key={b}
                  href={`/repair/brand/${encodeURIComponent(b)}`}
                  className="group flex items-center gap-3 p-4 rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-md bg-white transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 group-hover:bg-teal-100 transition-colors">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors leading-tight">
                      {b}
                    </div>
                    <div className="text-[11px] text-slate-500">View equipment &rarr;</div>
                  </div>
                </Link>
              ))}
            </div>

            {brands.length > 0 && (
              <div className="text-center mt-10">
                <p className="text-sm text-slate-700">
                  <span className="text-teal-700 font-bold">{brands.length} Brands</span> in our catalog
                </p>
              </div>
            )}
          </div>
        </section>

        {/* TABS */}
        {/* <section id="repair-tabs" className="bg-white border-b border-slate-200 sticky top-16 z-20 shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 sm:gap-6 overflow-x-auto py-3 text-xs sm:text-sm font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className={`py-2 px-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'book' ? 'bg-teal-800 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Book Repair Request</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('track')}
                className={`py-2 px-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'track' ? 'bg-teal-800 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>Track Repair Status</span>
              </button>
            </div>
          </div>
        </section> */}

        {/* TAB CONTENT */}
        {/* <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {activeTab === 'book' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                <div className="mb-6 pb-6 border-b border-slate-100">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Schedule Biomedical Service or Doorstep Repair
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Fill in your equipment details and an ISO-certified biomedical engineer will be dispatched.
                  </p>
                </div>

                {submittedTicket && (
                  <div className="mb-8 p-6 rounded-2xl bg-teal-50 border border-teal-200 space-y-3">
                    <div className="flex items-center gap-2 text-teal-900 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-teal-800" />
                      <span>Repair Request Confirmed! Ticket #{submittedTicket.ticketNumber}</span>
                    </div>
                    <p className="text-xs text-teal-800 leading-relaxed">
                      Your biomedical service request has been logged. Our operations desk has notified nearby
                      biomedical technicians in {submittedTicket.city}. You will receive an SMS and WhatsApp confirmation shortly.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('track')}
                        className="py-2 px-4 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
                      >
                        Track Ticket #{submittedTicket.ticketNumber} →
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubmittedTicket(null)}
                        className="py-2 px-4 rounded-xl bg-white border border-teal-300 text-teal-900 font-bold text-xs hover:bg-teal-50 transition-colors"
                      >
                        Book Another Equipment
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleBookingSubmit} className="space-y-6">
                  <div className="space-y-4">
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      1. Equipment & Problem Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Equipment Category</label>
                        <select
                          value={equipmentType}
                          onChange={(e) => setEquipmentType(e.target.value)}
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        >
                          <option value="Oxygen Concentrator (5L / 10L)">Oxygen Concentrator 5L</option>
                          <option value="Oxygen Concentrator (5L / 10L)">Oxygen Concentrator 10L</option>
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
                          placeholder="e.g. Philips, ResMed, Paramount, Dräger, Karma"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Model Name or Serial Number (Optional)</label>
                      <input
                        type="text"
                        value={modelOrSerial}
                        onChange={(e) => setModelOrSerial(e.target.value)}
                        placeholder="e.g. EverFlo 5L • SN: PH-2024-991"
                        className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Describe Fault / Symptoms</label>
                      <textarea
                        rows={3}
                        value={issueDescription}
                        onChange={(e) => setIssueDescription(e.target.value)}
                        placeholder="e.g. Oxygen purity alarm blinking yellow, low pressure, motor not turning on, remote control not adjusting bed backrest..."
                        className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      2. Contact & Delivery Location
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Contact Name</label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Aarav Malhotra"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+91 98000 00000"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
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
                          className={`w-full py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-medium focus:border-teal-800 focus:outline-none ${
                            user ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'
                          }`}
                        />
                        {user && (
                          <p className="text-[11px] text-slate-400 mt-1">
                            Ticket will be saved to your account so you can track it in your dashboard.
                          </p>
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
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">City</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Bangalore"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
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
                          <Link href="/auth/signin?redirect=/repair" className="font-bold underline hover:text-amber-900">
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
                          <span>Submit Repair Request & Dispatch Biomedical Engineer</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-slate-400 mt-2">
                      No upfront payment required for emergency dispatch. Diagnosis quote approved by you before any repairs.
                    </p>
                  </div>
                </form>
              </div>

              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>The Zimedcare Repair Guarantee</span>
                  </div>
                  <div className="space-y-3 text-xs text-slate-600">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900">100% Genuine OEM Spares:</strong> Direct sourced molecular
                        sieves, LINAK actuators, and sensors.
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900">NABL Calibrated Test Rigs:</strong> Digital flow meters,
                        water-column manometers, and electrical safety analyzers.
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900">Loaner Machine Guarantee:</strong> If workshop repair
                        exceeds 24 hours, a substitute unit is deployed for continuous therapy.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'track' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h2 className="text-xl font-black text-slate-900 mb-2">Live Repair Status Lookup</h2>
                <p className="text-xs text-slate-500 mb-4">
                  Enter your Zimedcare ticket ID or select one of the sample tickets below to track active service status.
                </p>
                <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchTicketQuery}
                      onChange={(e) => setSearchTicketQuery(e.target.value)}
                      placeholder="e.g. REP-2026-4821"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-teal-800 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchingTicket}
                    className="py-2.5 px-6 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors"
                  >
                    {searchingTicket ? 'Locating...' : 'Track Ticket'}
                  </button>
                </form>
                {trackError && (
                  <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{trackError}</span>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-500">Sample Active Tickets:</span>
                  {['REP-2026-4821', 'REP-2026-4822', 'REP-2026-4823'].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        setSearchTicketQuery(sample);
                        RepairService.getByTicket(sample).then((res) => {
                          if (res) setTrackedRequest(res);
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>

              {trackedRequest && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black text-slate-900">Ticket #{trackedRequest.ticketNumber}</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
                          {trackedRequest.priority}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Logged on {new Date(trackedRequest.createdAt).toLocaleDateString()} at{' '}
                        {new Date(trackedRequest.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Current Status</div>
                      <div className="text-lg font-black text-teal-800">{trackedRequest.status}</div>
                    </div>
                  </div>

                  <div className="py-4">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                      {STATUS_STEPS.map((step, idx) => {
                        const currentIdx = getStepIndex(trackedRequest.status);
                        const isDone = idx <= currentIdx;
                        const isCurrent = idx === currentIdx;
                        return (
                          <div key={step} className="flex flex-col items-center space-y-2">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                                isCurrent ? 'bg-teal-800 text-white ring-4 ring-teal-100' : isDone ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span
                              className={`text-[11px] font-bold leading-tight ${
                                isCurrent ? 'text-teal-800' : isDone ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                    <div>
                      <span className="font-semibold text-slate-500">Equipment Model:</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {trackedRequest.equipmentType} ({trackedRequest.brand})
                      </div>
                      {trackedRequest.modelOrSerial && (
                        <div className="text-[11px] text-slate-500">{trackedRequest.modelOrSerial}</div>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Assigned Biomedical Engineer:</span>
                      <div className="font-bold text-teal-800 mt-0.5">
                        {trackedRequest.assignedTechnician || 'Dispatching Nearest Engineer'}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-slate-500">Reported Problem:</span>
                      <div className="font-medium text-slate-800 mt-0.5">{trackedRequest.issueDescription}</div>
                    </div>
                    {trackedRequest.diagnosticNotes && (
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
                        <span className="font-bold text-teal-900 block mb-1">Biomedical Engineering Diagnostic Log:</span>
                        <div className="text-teal-800 leading-relaxed">{trackedRequest.diagnosticNotes}</div>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-slate-500">Service City:</span>
                      <div className="font-bold text-slate-900 mt-0.5">{trackedRequest.city}</div>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Cost Estimate:</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {trackedRequest.finalCost
                          ? `₹${trackedRequest.finalCost.toLocaleString()}`
                          : trackedRequest.estimatedCost
                          ? `₹${trackedRequest.estimatedCost.toLocaleString()} (Estimated)`
                          : 'Pending Diagnosis'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div> */}
      </main>

      <Footer />
    </div>
  );
}

export default function RepairPageClient() {
  return <RepairContent />;
}
