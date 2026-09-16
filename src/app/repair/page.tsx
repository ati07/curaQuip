'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { RepairServicePackage, RepairRequest, RepairPriority, RepairStatus } from '@/types';
import { RepairService } from '@/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  Wrench,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowRight,
  PhoneCall,
  Calendar,
  Building2,
  Sparkles,
  Activity,
  Wind,
  BedDouble,
  Accessibility,
  HeartPulse,
  User,
  MapPin,
  FileCheck,
  ChevronRight,
  Truck,
  RotateCcw,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  Wind,
  BedDouble,
  Activity,
  Accessibility,
  HeartPulse,
  ShieldCheck,
  Wrench,
};

function RepairContent() {
  const searchParams = useSearchParams();
  const preSelectedPackageId = searchParams.get('package');
  const preSelectedCategory = searchParams.get('category');

  const { user } = useAuth();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<RepairServicePackage[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Tab: 'book' | 'track' | 'packages' | 'standards'
  const [activeTab, setActiveTab] = useState<'book' | 'track' | 'packages'>('book');

  // Booking Form State
  const [equipmentType, setEquipmentType] = useState('Oxygen Concentrator (5L / 10L)');
  const [brand, setBrand] = useState('');
  const [modelOrSerial, setModelOrSerial] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<RepairPriority>('Urgent (Same-Day)');
  const [serviceType, setServiceType] = useState<'Doorstep Inspection' | 'Depot Overhaul' | 'Annual Maintenance (AMC)'>('Doorstep Inspection');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('Flat 402, Green Glen Heights, Bellandur');
  const [city, setCity] = useState('Bangalore');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<RepairRequest | null>(null);

  // Tracking State
  const [searchTicketQuery, setSearchTicketQuery] = useState('REP-2026-4821');
  const [trackedRequest, setTrackedRequest] = useState<RepairRequest | null>(null);
  const [trackError, setTrackError] = useState('');
  const [searchingTicket, setSearchingTicket] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const pkgs = await RepairService.getPackages();
      setPackages(pkgs);

      // Pre-select if query param provided
      if (preSelectedPackageId) {
        const found = pkgs.find((p) => p.id === preSelectedPackageId);
        if (found) {
          setEquipmentType(found.category);
          setIssueDescription(`Requested service: ${found.title}`);
        }
      } else if (preSelectedCategory) {
        setEquipmentType(preSelectedCategory);
      }

      // Pre-load default tracked request
      const defaultReq = await RepairService.getByTicket('REP-2026-4821');
      if (defaultReq) {
        setTrackedRequest(defaultReq);
      }
      setLoading(false);
    }
    load();
  }, [preSelectedPackageId, preSelectedCategory]);

  const handlePackageSelect = (pkg: RepairServicePackage) => {
    setEquipmentType(pkg.category);
    setIssueDescription(`Service package: ${pkg.title}`);
    setActiveTab('book');
    window.scrollTo({ top: 350, behavior: 'smooth' });
    showToast(`Selected ${pkg.title}`, 'info');
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !issueDescription) {
      showToast('Please complete all required fields.', 'error');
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
        estimatedCost: serviceType === 'Doorstep Inspection' ? 499 : 1299,
      });

      setSubmittedTicket(newReq);
      setTrackedRequest(newReq);
      setSearchTicketQuery(newReq.ticketNumber);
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
        {/* 1. HERO SECTION */}
        <section className="relative bg-gradient-to-b from-slate-950 via-slate-900 to-teal-950 text-white py-14 sm:py-20 overflow-hidden">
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
                  Fast doorstep diagnostic, repair, and ultrasonic sanitization for oxygen concentrators, ICU beds,
                  CPAP/BiPAP, patient monitors, and wheelchairs. Certified biomedical engineers with 90-day warranty.
                </p>

                {/* Quick Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-semibold text-slate-300">
                  <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                    <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>2-Hour Doorstep</span>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                    <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>ISO 13485 Certified</span>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>90-Day Warranty</span>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                    <RotateCcw className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>Loaner Unit Support</span>
                  </div>
                </div>
              </div>

              {/* Quick Contact & Emergency Call Card */}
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
                      href="tel:+9118004252872"
                      className="text-xl font-black text-white hover:text-teal-400 transition-colors flex items-center gap-2 mt-1"
                    >
                      <PhoneCall className="w-5 h-5 text-teal-400" />
                      1800-425-ZIME (9463)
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
                      <span>Book Emergency 2-Hour Visit</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. NAVIGATION TABS */}
        <section className="bg-white border-b border-slate-200 sticky top-16 z-20 shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 sm:gap-6 overflow-x-auto py-3 text-xs sm:text-sm font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className={`py-2 px-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'book'
                    ? 'bg-teal-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Book Repair Request</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('track')}
                className={`py-2 px-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'track'
                    ? 'bg-teal-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>Track Repair Status</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('packages')}
                className={`py-2 px-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'packages'
                    ? 'bg-teal-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Repair Packages & AMC</span>
              </button>
            </div>
          </div>
        </section>

        {/* 3. MAIN TAB CONTENT */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {/* TAB 1: BOOKING FORM */}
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
                  {/* Step 1: Equipment Selection */}
                  <div className="space-y-4">
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      1. Equipment & Problem Details
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Equipment Category *
                        </label>
                        <select
                          value={equipmentType}
                          onChange={(e) => setEquipmentType(e.target.value)}
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        >
                          <option value="Oxygen Concentrator (5L / 10L)">Oxygen Concentrator (5L / 10L)</option>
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
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Brand / Manufacturer *
                        </label>
                        <input
                          type="text"
                          required
                          value={brand}
                          onChange={(e) => setBrand(e.target.value)}
                          placeholder="e.g. Philips, ResMed, Paramount, Dräger, Karma"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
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
                        className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Describe Fault / Symptoms *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={issueDescription}
                        onChange={(e) => setIssueDescription(e.target.value)}
                        placeholder="e.g. Oxygen purity alarm blinking yellow, low pressure, motor not turning on, remote control not adjusting bed backrest..."
                        className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Step 2: Service Urgency & Mode */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      2. Service Mode & Urgency
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div
                        onClick={() => setServiceType('Doorstep Inspection')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          serviceType === 'Doorstep Inspection'
                            ? 'border-teal-800 bg-teal-50/50 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs text-slate-900">Doorstep Inspection</span>
                          <span className="text-[10px] font-bold text-teal-800">₹499</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Biomedical tech tests equipment on-site. Inspection fee adjusted in repair bill.
                        </p>
                      </div>

                      <div
                        onClick={() => setServiceType('Depot Overhaul')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          serviceType === 'Depot Overhaul'
                            ? 'border-teal-800 bg-teal-50/50 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs text-slate-900">Workshop Overhaul</span>
                          <span className="text-[10px] font-bold text-teal-800">Free Pickup</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Free doorstep pickup & return with loaner replacement machine if required.
                        </p>
                      </div>

                      <div
                        onClick={() => setServiceType('Annual Maintenance (AMC)')}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          serviceType === 'Annual Maintenance (AMC)'
                            ? 'border-teal-800 bg-teal-50/50 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs text-slate-900">Annual AMC</span>
                          <span className="text-[10px] font-bold text-teal-800">From ₹4,999</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Quarterly preventive checkups, free filter changes, and emergency priority.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Urgency Level
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(['Standard (24-48 hrs)', 'Urgent (Same-Day)', 'Critical ICU (2 Hours)'] as RepairPriority[]).map(
                          (prio) => (
                            <button
                              key={prio}
                              type="button"
                              onClick={() => setPriority(prio)}
                              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                                priority === prio
                                  ? prio.includes('Critical')
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'bg-teal-800 text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {prio}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Patient / Location Details */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      3. Contact & Delivery Location
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Contact Name *</label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Aarav Malhotra"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number *</label>
                        <input
                          type="tel"
                          required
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
                          placeholder="name@email.com"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Address Line *</label>
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="House/Flat No, Apartment, Street name"
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">City *</label>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:border-teal-800 focus:outline-none"
                        >
                          <option value="Bangalore">Bangalore</option>
                          <option value="Mumbai">Mumbai</option>
                          <option value="Delhi NCR">Delhi NCR</option>
                          <option value="Pune">Pune</option>
                          <option value="Hyderabad">Hyderabad</option>
                          <option value="Chennai">Chennai</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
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

              {/* Right Side: Standards & Loaner Policy */}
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

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-800 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900">90-Day Repair Warranty:</strong> All replaced components
                        and calibration settings carry full warranty coverage.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-teal-950 to-slate-900 text-white rounded-3xl p-6 shadow-md space-y-3">
                  <div className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                    Need Hospital / Clinic AMC?
                  </div>
                  <h3 className="text-lg font-bold">Annual Equipment Maintenance Contracts</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Customized SLA maintenance packages for nursing homes, clinics, and home ICUs with scheduled quarterly audits.
                  </p>
                  <a
                    href="tel:+9118004252872"
                    className="inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Speak with Biomedical Head
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TRACK STATUS */}
          {activeTab === 'track' && (
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Tracker Search Bar */}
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

              {/* Tracked Request Details */}
              {trackedRequest && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black text-slate-900">
                          Ticket #{trackedRequest.ticketNumber}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
                          {trackedRequest.priority}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Logged on {new Date(trackedRequest.createdAt).toLocaleDateString()} at{' '}
                        {new Date(trackedRequest.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    <div className="text-right sm:text-right">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Current Status</div>
                      <div className="text-lg font-black text-teal-800">{trackedRequest.status}</div>
                    </div>
                  </div>

                  {/* Progress Visualizer */}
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
                                isCurrent
                                  ? 'bg-teal-800 text-white ring-4 ring-teal-100'
                                  : isDone
                                  ? 'bg-teal-100 text-teal-800'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span
                              className={`text-[11px] font-bold leading-tight ${
                                isCurrent
                                  ? 'text-teal-800'
                                  : isDone
                                  ? 'text-slate-900'
                                  : 'text-slate-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ticket Information Matrix */}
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
                        <span className="font-bold text-teal-900 block mb-1">
                          Biomedical Engineering Diagnostic Log:
                        </span>
                        <div className="text-teal-800 leading-relaxed">{trackedRequest.diagnosticNotes}</div>
                      </div>
                    )}

                    <div>
                      <span className="font-semibold text-slate-500">Patient / Facility Location:</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {trackedRequest.address}, {trackedRequest.city}
                      </div>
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

          {/* TAB 3: PACKAGES & PRICING */}
          {activeTab === 'packages' && (
            <div className="space-y-8">
              <div className="text-center max-w-2xl mx-auto">
                <div className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                  Transparent Calibration & Maintenance
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  Standardized Service Packages
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-2">
                  All packages include biomedical safety certificate, digital calibration readings, and 90-day parts warranty.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {packages.map((pkg) => {
                  const IconComp = ICON_MAP[pkg.iconName] || Wrench;
                  return (
                    <div
                      key={pkg.id}
                      className={`bg-white border rounded-3xl p-6 flex flex-col justify-between transition-all ${
                        pkg.isPopular
                          ? 'border-teal-800 shadow-md ring-1 ring-teal-800/10'
                          : 'border-slate-200 shadow-xs hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center">
                            <IconComp className="w-5 h-5" />
                          </div>
                          {pkg.isPopular && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-800 text-white">
                              Most Requested
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {pkg.category}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{pkg.title}</h3>
                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">{pkg.description}</p>

                        <div className="my-4 py-3 border-y border-slate-100 flex items-baseline justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Standard Base Fee</span>
                            <div className="text-xl font-black text-slate-900">₹{pkg.basePrice.toLocaleString()}</div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Turnaround</span>
                            <div className="text-xs font-bold text-teal-800">{pkg.turnaroundTime}</div>
                          </div>
                        </div>

                        <div className="space-y-2 mb-6">
                          {pkg.features.map((feat, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-800 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePackageSelect(pkg)}
                        className="w-full py-2.5 px-4 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <span>Select Service Package</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function RepairPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-teal-800 font-bold text-sm">
          Loading biomedical repair center...
        </div>
      }
    >
      <RepairContent />
    </Suspense>
  );
}
