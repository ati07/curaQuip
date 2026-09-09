'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHero from '@/components/layout/PageHero';
import { useToast } from '@/context/ToastContext';
import { CMSService } from '@/services';
import type { SiteSettings, Enquiry } from '@/types';
import { Phone, Mail, MapPin, Clock, Send, Loader2, CheckCircle2 } from 'lucide-react';

type EnquiryType = Enquiry['type'];

const ENQUIRY_TYPES: { value: EnquiryType; label: string }[] = [
  { value: 'general', label: 'General enquiry' },
  { value: 'product', label: 'Product question' },
  { value: 'callback', label: 'Request a callback' },
  { value: 'bulk', label: 'Bulk / institutional order' },
];

export default function ContactPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'general' as EnquiryType,
    message: '',
  });

  useEffect(() => {
    CMSService.getSettings().then(setSettings);
  }, []);

  const update = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.message.trim()) {
      showToast('Please fill in all required fields', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await CMSService.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        type: form.type,
        message: form.message.trim(),
      });
      setSubmitted(true);
      showToast('Thanks! Our team will reach out shortly.', 'success');
      setForm({ name: '', email: '', phone: '', type: 'general', message: '' });
    } catch {
      showToast('Something went wrong. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const contactCards = [
    {
      icon: Phone,
      label: 'Call us',
      value: settings?.supportPhone ?? '1800-425-CURA',
      sub: settings?.emergencyPhone ? `Emergency: ${settings.emergencyPhone}` : '24x7 support',
      href: `tel:${(settings?.supportPhone ?? '').replace(/[^0-9+]/g, '')}`,
    },
    {
      icon: Mail,
      label: 'Email us',
      value: settings?.supportEmail ?? 'care@curaquip.com',
      sub: 'Replies within a few hours',
      href: `mailto:${settings?.supportEmail ?? 'care@curaquip.com'}`,
    },
    {
      icon: MapPin,
      label: 'Visit us',
      value: settings?.address ?? 'CuraQuip Medical, India',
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

                  <Field label="Email" required>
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

                  <Field label="Message" required>
                    <textarea
                      value={form.message}
                      onChange={(e) => update('message', e.target.value)}
                      rows={5}
                      className="input resize-none"
                      placeholder="Tell us a bit about what you need…"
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
                        <Send className="w-4 h-4" /> Send message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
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
