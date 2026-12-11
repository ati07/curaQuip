'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X, Phone, CheckCircle, Loader2 } from 'lucide-react';
import { useCallbackPopup } from '@/context/CallbackPopupContext';
import { CallbackRequestService } from '@/services';

const SESSION_KEY = 'cbr_dismissed';

const PRODUCT_OPTIONS = [
  'Hospital Bed',
  'Oxygen Concentrator',
  'Wheelchair',
  'ICU Patient Monitor',
  'CPAP / BiPAP Machine',
  'Ventilator',
  'Infusion Pump',
  'Suction Machine',
  'Pulse Oximeter',
  'Blood Pressure Monitor',
  'Nebulizer',
  'Other',
];

type Step = 'form' | 'success';

export default function CallbackPopup() {
  const pathname = usePathname();
  const { isOpen, openPopup, closePopup } = useCallbackPopup();
  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [productInterest, setProductInterest] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  const isExcluded = pathname.startsWith('/admin') || pathname.startsWith('/checkout');

  // Auto-show after 10 s (once per session, skip excluded pages)
  useEffect(() => {
    if (isExcluded) return;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SESSION_KEY)) return;
    const timer = setTimeout(() => openPopup(), 10000);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape-key dismiss
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  function handleClose() {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(SESSION_KEY, '1');
    closePopup();
    // Reset form state so it's fresh next time it's manually opened
    setTimeout(() => { setStep('form'); setError(''); }, 300);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Please enter your name.'); return; }
    if (!/^\d{10}$/.test(mobile.trim())) { setError('Enter a valid 10-digit mobile number.'); return; }
    setSubmitting(true);
    try {
      await CallbackRequestService.create({
        name: name.trim(),
        mobile: mobile.trim(),
        productInterest: productInterest || undefined,
      });
      setStep('success');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen || isExcluded) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === overlayRef.current) handleClose(); }}
    >
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-teal-600 px-6 pt-6 pb-5">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-teal-100 hover:bg-teal-500 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-white leading-tight">Request a Free Callback</h2>
              <p className="text-teal-100 text-xs mt-0.5">Our team will call you within working hours</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {step === 'form' ? (
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <div>
                <label htmlFor="cb-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cb-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition"
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="cb-mobile" className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cb-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition"
                  inputMode="numeric"
                />
              </div>
              <div>
                <label htmlFor="cb-interest" className="block text-xs font-bold text-slate-700 mb-1">
                  Equipment / Interest <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <select
                  id="cb-interest"
                  value={productInterest}
                  onChange={(e) => setProductInterest(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition bg-white"
                >
                  <option value="">Select equipment...</option>
                  {PRODUCT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : 'Request Callback'}
              </button>
              <p className="text-[10px] text-slate-400 text-center">
                We respect your privacy. No spam, ever.
              </p>
            </form>
          ) : (
            <div className="text-center py-4 space-y-3">
              <CheckCircle className="w-12 h-12 text-teal-500 mx-auto" />
              <div>
                <h3 className="font-black text-slate-900 text-base">We&apos;ll call you soon!</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Thank you, {name.split(' ')[0]}. Our team will reach you at <strong>{mobile}</strong> during working hours.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
