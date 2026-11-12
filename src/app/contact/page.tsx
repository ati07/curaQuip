'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHero from '@/components/layout/PageHero';
import { useToast } from '@/context/ToastContext';
import { CMSService, CategoryService } from '@/services';
import type { SiteSettings, Enquiry } from '@/types';
import { Phone, Mail, MapPin, Clock, Loader2, CheckCircle2, Wrench, CalendarClock, MessageCircle } from 'lucide-react';
import { WORKSHOP_LOCATIONS } from '@/lib/company';

type EnquiryType = Enquiry['type'];
type ServiceType = NonNullable<Enquiry['serviceType']>;

const ENQUIRY_TYPES: { value: EnquiryType; label: string }[] = [
  { value: 'general', label: 'General enquiry' },
  { value: 'product', label: 'Product question' },
  { value: 'callback', label: 'Request a callback' },
  { value: 'bulk', label: 'Bulk / institutional order' },
];

// Two-tab service intent, mirroring the reference contact form.
const SERVICE_TABS: { value: ServiceType; label: string; icon: typeof Wrench }[] = [
  { value: 'service_repair', label: 'Service & Repair', icon: Wrench },
  { value: 'rental', label: 'Rental Enquiry', icon: CalendarClock },
];

// Service cities / hubs.
const CITIES = ['Mumbai (Head Office / Hub)', 'Pune (Branch Hub)', 'Lucknow (Branch Hub)'];

// Fallback WhatsApp business line if none is configured in admin settings.
// Country code + number, no '+' or spaces (wa.me format).
const FALLBACK_WHATSAPP_NUMBER = '917977336546';

// Used only if the catalog categories haven't loaded.
const FALLBACK_CATEGORIES = [
  'Hospital Beds',
  'Oxygen Concentrators',
  'Wheelchairs & Mobility',
  'CPAP / BiPAP Machines',
  'Patient Monitors',
];

export default function ContactPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    serviceType: 'service_repair' as ServiceType,
    name: '',
    email: '',
    phone: '',
    city: '',
    equipmentCategory: '',
    type: 'general' as EnquiryType,
    message: '',
  });

  useEffect(() => {
    CMSService.getSettings().then(setSettings);
    CategoryService.getAll()
      .then((cats) => setCategories(cats.filter((c) => c.isActive).map((c) => c.name)))
      .catch(() => {});
  }, []);

  const update = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const categoryOptions = categories.length ? categories : FALLBACK_CATEGORIES;
  const isRental = form.serviceType === 'rental';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      !form.message.trim() ||
      !form.city ||
      !form.equipmentCategory
    ) {
      showToast('Please fill in all required fields', 'error');
      return;
    }
    // Open a blank tab synchronously inside the click gesture so the WhatsApp
    // redirect below isn't blocked by the popup blocker after the await.
    const waWindow = window.open('', '_blank');
    setSubmitting(true);
    try {
      await CMSService.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        type: form.type,
        message: form.message.trim(),
        serviceType: form.serviceType,
        city: form.city,
        equipmentCategory: form.equipmentCategory,
      });

      // Hand the enquiry off to WhatsApp with the details pre-filled.
      const serviceLabel = isRental ? 'Rental Enquiry' : 'Service & Repair';
      const lines = [
        `*New ${serviceLabel} — Zimedcare*`,
        '',
        `Name: ${form.name.trim()}`,
        `Phone: ${form.phone.trim()}`,
        `Email: ${form.email.trim()}`,
        `City / Hub: ${form.city}`,
        `Equipment: ${form.equipmentCategory}`,
        `Enquiry type: ${ENQUIRY_TYPES.find((t) => t.value === form.type)?.label ?? form.type}`,
        '',
        `${isRental ? 'Requirement' : 'Reported issue'}: ${form.message.trim()}`,
      ].filter(Boolean);
      // Normalise the admin-configured number to wa.me digits; fall back if unset.
      const waNumber = (settings?.whatsappNumber ?? '').replace(/[^0-9]/g, '') || FALLBACK_WHATSAPP_NUMBER;
      const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
      if (waWindow) waWindow.location.href = waUrl;
      else window.location.href = waUrl;

      setSubmitted(true);
      showToast('Thanks! Opening WhatsApp with your details…', 'success');
      setForm({
        serviceType: 'service_repair',
        name: '',
        email: '',
        phone: '',
        city: '',
        equipmentCategory: '',
        type: 'general',
        message: '',
      });
    } catch {
      if (waWindow) waWindow.close();
      showToast('Something went wrong. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const contactCards = [
    {
      icon: Phone,
      label: 'Call us',
      value: settings?.supportPhone ?? '+91 7977336546',
      sub: settings?.emergencyPhone ? `Emergency: ${settings.emergencyPhone}` : '24x7 support',
      href: `tel:${(settings?.supportPhone ?? '').replace(/[^0-9+]/g, '')}`,
    },
    {
      icon: Mail,
      label: 'Email us',
      value: settings?.supportEmail ?? 'care@zimedcare.com',
      sub: 'Replies within a few hours',
      href: `mailto:${settings?.supportEmail ?? 'care@zimedcare.com'}`,
    },
    {
      icon: MapPin,
      label: 'Visit us',
      value: settings?.address ?? 'Zimedcare Medical, India',
      sub: 'By appointment',
    },
    {
      icon: Clock,
      label: 'Hours',
      value: 'Mon–Sat, 8am–9pm',
      sub: 'Emergency rentals 24x7',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1">
        <PageHero
          eyebrow="Contact"
          title="We're here to help"
          subtitle="Questions about a product, a rental, or an ongoing order? Reach out and our care team will get back to you quickly."
          crumbs={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-5 gap-8">
          {/* Contact info */}
          <div className="lg:col-span-2 space-y-4">
            {contactCards.map((c) => {
              const Icon = c.icon;
              const inner = (
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-teal-600/10 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">{c.label}</div>
                    <div className="font-bold text-slate-900 break-words">{c.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{c.sub}</div>
                  </div>
                </div>
              );
              return (
                <div key={c.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                  {c.href ? (
                    <a href={c.href} className="block hover:opacity-80 transition-opacity">
                      {inner}
                    </a>
                  ) : (
                    inner
                  )}
                </div>
              );
            })}
          </div>

          {/* Form */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8">
              {submitted ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-teal-600/10 flex items-center justify-center mx-auto mb-5">
                    <CheckCircle2 className="w-8 h-8 text-teal-600" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900">Message received</h2>
                  <p className="mt-2 text-sm text-slate-500 max-w-sm mx-auto">
                    Thank you for reaching out. A member of our care team will contact you shortly.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <h2 className="text-lg font-black text-slate-900">Send us a message</h2>

                  {/* Service intent tabs */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
                    {SERVICE_TABS.map((tab) => {
                      const TabIcon = tab.icon;
                      const active = form.serviceType === tab.value;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, serviceType: tab.value }))}
                          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                            active ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          <TabIcon className="w-4 h-4" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="City / Hub" required>
                      <select
                        value={form.city}
                        onChange={(e) => update('city', e.target.value)}
                        className="input"
                      >
                        <option value="" disabled>
                          Select your city / hub
                        </option>
                        {CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Equipment category" required>
                      <select
                        value={form.equipmentCategory}
                        onChange={(e) => update('equipmentCategory', e.target.value)}
                        className="input"
                      >
                        <option value="" disabled>
                          Select equipment category
                        </option>
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="Other">Other</option>
                      </select>
                    </Field>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Full name" required>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => update('name', e.target.value)}
                        className="input"
                        placeholder="Your name"
                      />
                    </Field>
                    <Field label="Phone" required>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => update('phone', e.target.value)}
                        className="input"
                        placeholder="+91 98765 43210"
                      />
                    </Field>
                  </div>

                  <Field label="Email">
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      className="input"
                      placeholder="you@example.com"
                    />
                  </Field>

                  <Field label="What can we help with?">
                    <select
                      value={form.type}
                      onChange={(e) => update('type', e.target.value)}
                      className="input"
                    >
                      {ENQUIRY_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label={isRental ? 'Rental requirement / duration needed' : 'Reported issue / fault description'} required>
                    <textarea
                      value={form.message}
                      onChange={(e) => update('message', e.target.value)}
                      rows={5}
                      className="input resize-none"
                      placeholder={
                        isRental
                          ? 'Which equipment, for how long, and delivery location…'
                          : 'Describe the fault or the help you need…'
                      }
                    />
                  </Field>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Sending…
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4" />{' '}
                        {isRental ? 'Send Rental Enquiry on WhatsApp' : 'Send Service Enquiry on WhatsApp'}
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center -mt-2">
                    Submitting saves your request and opens WhatsApp with the details pre-filled.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
        {/* Workshop Locations */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="mb-6">
            <div className="text-xs font-bold text-teal-700 uppercase tracking-wider mb-1">Our Workshops</div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">3 Physical Workshop Locations in India</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {WORKSHOP_LOCATIONS.map((loc) => (
              <div key={loc.city} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{loc.city}</div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700">
                      {loc.badge}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-semibold text-teal-600">{loc.area}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{loc.address}</p>
                <a
                  href={`tel:${loc.phone.replace(/[^0-9+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" /> {loc.phone}
                </a>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />

      <style jsx>{`
        :global(.input) {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid rgb(226 232 240);
          background: white;
          padding: 0.65rem 0.85rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        :global(.input:focus) {
          border-color: rgb(13 148 136);
          box-shadow: 0 0 0 3px rgb(13 148 136 / 0.12);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-slate-600 mb-1.5">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}
