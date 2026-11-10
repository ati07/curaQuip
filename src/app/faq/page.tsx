'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHero from '@/components/layout/PageHero';
import { CMSService } from '@/services';
import type { FAQItem } from '@/types';
import { Search, ChevronDown, HelpCircle, Loader2, MessageCircle } from 'lucide-react';

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    CMSService.getFAQs()
      .then((data) => {
        const active = data
          .filter((f) => f.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setFaqs(active);
        setOpenId(active[0]?.id ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category));
    return ['All', ...Array.from(set)];
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      const matchesCategory = activeCategory === 'All' || f.category === activeCategory;
      const matchesQuery =
        !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [faqs, query, activeCategory]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1">
        <PageHero
          eyebrow="Help Centre"
          title="Frequently asked questions"
          subtitle="Answers about rentals, delivery, sterilization, pricing, and support. Can't find what you're looking for? Reach out any time."
          crumbs={[{ label: 'Home', href: '/' }, { label: 'FAQ' }]}
        >
          <div className="mt-6 relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions…"
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/95 text-slate-900 text-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
        </PageHero>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <>
              {/* Category filters */}
              <div className="flex flex-wrap gap-2 mb-8">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCategory(c)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                      activeCategory === c
                        ? 'bg-teal-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-16">
                  <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 font-medium">No questions match your search.</p>
                  <button
                    onClick={() => {
                      setQuery('');
                      setActiveCategory('All');
                    }}
                    className="mt-3 text-sm font-bold text-teal-600 hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((f) => {
                    const isOpen = openId === f.id;
                    return (
                      <div
                        key={f.id}
                        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                      >
                        <button
                          onClick={() => setOpenId(isOpen ? null : f.id)}
                          className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left"
                          aria-expanded={isOpen}
                        >
                          <span className="font-bold text-slate-900 text-sm sm:text-base">{f.question}</span>
                          <ChevronDown
                            className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        <div
                          className={`grid transition-all duration-200 ${
                            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                          }`}
                        >
                          <div className="overflow-hidden">
                            <p className="px-5 sm:px-6 pb-5 text-sm text-slate-600 leading-relaxed">{f.answer}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Still need help */}
              <div className="mt-12 rounded-3xl bg-gradient-to-r from-teal-600 to-teal-700 text-white p-8 sm:p-10 text-center">
                <MessageCircle className="w-8 h-8 mx-auto mb-3 text-teal-100" />
                <h2 className="text-xl font-black tracking-tight">Still have questions?</h2>
                <p className="mt-2 text-sm text-teal-50 max-w-md mx-auto">
                  Our care team is happy to help you choose, rent, or service the right equipment.
                </p>
                <Link
                  href="/contact"
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-teal-700 text-sm font-bold hover:bg-teal-50 transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
