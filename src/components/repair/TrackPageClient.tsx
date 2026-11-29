'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { RepairTrackingInfo, RepairStatus } from '@/types';
import { RepairService } from '@/services';
import { gaEvent } from '@/lib/analytics';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Wrench,
  PhoneCall,
  MapPin,
  ArrowRight,
  XCircle,
} from 'lucide-react';

const STATUS_STEPS: RepairStatus[] = [
  'Requested',
  'Technician Assigned',
  'In Diagnostic',
  'In Repair',
  'Calibrated & Tested',
  'Completed',
];

function getStepIndex(status: RepairStatus): number {
  if (status === 'Awaiting Approval') return 2;
  const idx = STATUS_STEPS.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export default function TrackPageClient() {
  const searchParams = useSearchParams();
  const ticketParam = searchParams.get('ticket');

  const [query, setQuery] = useState(ticketParam || '');
  const [ticket, setTicket] = useState<RepairTrackingInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticketParam) return;
    setLoading(true);
    setError('');
    RepairService.getByTicket(ticketParam)
      .then((res) => {
        if (res) setTicket(res);
        else setError(`Ticket "${ticketParam}" not found.`);
      })
      .catch(() => setError('Could not load ticket. Please try again.'))
      .finally(() => setLoading(false));
  }, [ticketParam]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = query.trim();
    if (!t) return;
    setError('');
    setTicket(null);
    setLoading(true);
    try {
      const res = await RepairService.getByTicket(t);
      if (res) setTicket(res);
      else setError(`Ticket "${t}" not found. Check the number and try again.`);
    } catch {
      setError('Could not load ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isCancelled = ticket?.status === 'Cancelled';
  const stepIndex = ticket && !isCancelled ? getStepIndex(ticket.status) : -1;
  const progressPct = stepIndex >= 0 ? (stepIndex / (STATUS_STEPS.length - 1)) * 100 : 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-b from-slate-900 to-slate-800 py-12 text-white">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold">
              <Search className="w-3.5 h-3.5" /> Live Repair Tracker
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Track Your Repair</h1>
            <p className="text-sm text-slate-300">
              Real-time status and engineer updates for your repair ticket.
            </p>
          </div>
        </section>

        {/* Sticky search bar */}
        <section className="bg-white border-b border-slate-200 py-5 sticky top-16 z-10 shadow-sm">
          <div className="max-w-2xl mx-auto px-4 sm:px-6">
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter ticket number — e.g. REP-2026-4821"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/10"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm transition-colors"
              >
                {loading ? 'Loading…' : 'Track'}
              </button>
            </form>
            {error && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </section>

        {/* Result */}
        <section className="py-10">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-6">

            {loading && (
              <div className="flex justify-center py-16">
                <div className="w-8 h-8 rounded-full border-2 border-teal-200 border-t-teal-700 animate-spin" />
              </div>
            )}

            {!loading && ticket && (
              <>
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  {/* Ticket header */}
                  <div className="p-6 border-b border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ticket</span>
                          <h2 className="text-xl font-black text-slate-900">#{ticket.ticketNumber}</h2>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            ticket.priority.includes('Critical')
                              ? 'bg-rose-100 text-rose-700'
                              : ticket.priority.includes('Urgent')
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Logged{' '}
                          {new Date(ticket.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                      <div className={`self-start px-3 py-1.5 rounded-xl text-sm font-black whitespace-nowrap ${
                        isCancelled
                          ? 'bg-rose-100 text-rose-700'
                          : ticket.status === 'Completed' || ticket.status === 'Calibrated & Tested'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-teal-100 text-teal-800'
                      }`}>
                        {ticket.status}
                      </div>
                    </div>
                  </div>

                  {/* Progress stepper */}
                  <div className="px-6 py-5 bg-slate-50/60 border-b border-slate-100">
                    {!isCancelled ? (
                      <>
                        <div className="relative h-1.5 bg-slate-200 rounded-full mb-6 overflow-hidden">
                          <div
                            className="absolute left-0 top-0 h-full bg-teal-500 rounded-full transition-all duration-700"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-6 gap-1 text-center">
                          {STATUS_STEPS.map((step, idx) => {
                            const isDone = idx < stepIndex;
                            const isCurrent = idx === stepIndex;
                            return (
                              <div key={step} className="flex flex-col items-center gap-1.5">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                                  isCurrent
                                    ? 'bg-teal-700 text-white ring-4 ring-teal-100'
                                    : isDone
                                    ? 'bg-teal-500 text-white'
                                    : 'bg-white border-2 border-slate-200 text-slate-400'
                                }`}>
                                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                                </div>
                                <span className={`text-[9px] sm:text-[10px] font-semibold leading-tight ${
                                  isCurrent ? 'text-teal-800' : isDone ? 'text-slate-600' : 'text-slate-400'
                                }`}>
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {ticket.status === 'Awaiting Approval' && (
                          <div className="mt-4 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            Cost estimate ready — our team will confirm before proceeding.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-rose-600 font-bold text-sm py-1">
                        <XCircle className="w-5 h-5" />
                        This repair ticket has been cancelled.
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Equipment</div>
                      <div className="font-bold text-slate-900 text-sm">{ticket.equipmentType}</div>
                      <div className="text-slate-500">
                        {ticket.brand}
                        {ticket.modelOrSerial ? ` · ${ticket.modelOrSerial}` : ''}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Engineer</div>
                      {ticket.assignedTechnician ? (
                        <>
                          <div className="font-bold text-teal-700 text-sm">{ticket.assignedTechnician}</div>
                          <div className="text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {ticket.city}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-bold text-slate-400 text-sm">Dispatching technician…</div>
                          <div className="text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {ticket.city}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Cost</div>
                      <div className="font-bold text-slate-900 text-sm">
                        {ticket.finalCost
                          ? `₹${ticket.finalCost.toLocaleString('en-IN')}`
                          : ticket.estimatedCost
                          ? `₹${ticket.estimatedCost.toLocaleString('en-IN')} (Estimated)`
                          : 'Pending diagnosis'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Type</div>
                      <div className="font-bold text-slate-900 text-sm">{ticket.serviceType}</div>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reported Problem</div>
                      <div className="text-slate-700 leading-relaxed">{ticket.issueDescription}</div>
                    </div>

                    {ticket.diagnosticNotes && (
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-teal-50 border border-teal-100 space-y-1">
                        <div className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Engineer Notes</div>
                        <div className="text-teal-900 leading-relaxed">{ticket.diagnosticNotes}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/repair"
                    className="py-2.5 px-5 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 transition-colors"
                  >
                    <Wrench className="w-4 h-4" /> Book Another Repair
                  </Link>
                  <a
                    href="tel:+917977336546"
                    onClick={() => gaEvent('phone_click', { source: 'repair_track' })}
                    className="py-2.5 px-5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-sm flex items-center gap-2 transition-colors"
                  >
                    <PhoneCall className="w-4 h-4" /> +91 79773 36546
                  </a>
                </div>
              </>
            )}

            {!loading && !ticket && !error && (
              <div className="text-center py-16 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto">
                  <Wrench className="w-6 h-6 text-teal-700" />
                </div>
                <div className="text-base font-bold text-slate-700">Enter your ticket number above</div>
                <div className="text-sm text-slate-400 leading-relaxed">
                  Your ticket number was sent after booking a repair.<br />
                  It looks like{' '}
                  <span className="font-mono font-bold text-slate-600">REP-2026-XXXX</span>
                </div>
                <div className="pt-2">
                  <Link
                    href="/repair"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-600 transition-colors"
                  >
                    Book a repair <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
