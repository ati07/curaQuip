'use client';

import React from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHero from '@/components/layout/PageHero';

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface PolicyPageProps {
  title: string;
  eyebrow?: string;
  intro: string;
  lastUpdated: string;
  sections: PolicySection[];
}

/**
 * Shared renderer for legal/policy pages (Terms, Privacy, Shipping, Returns) so the
 * long-form content pages stay consistent and are not duplicated per route.
 */
export default function PolicyPage({ title, eyebrow = 'Legal & Policies', intro, lastUpdated, sections }: PolicyPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1">
        <PageHero
          eyebrow={eyebrow}
          title={title}
          subtitle={intro}
          crumbs={[{ label: 'Home', href: '/' }, { label: title }]}
        />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs text-slate-500 mb-8">
            Last updated:{' '}
            <time className="font-semibold text-slate-700">{lastUpdated}</time>
          </p>

          <div className="space-y-10">
            {sections.map((s, i) => (
              <section key={i} aria-labelledby={`policy-section-${i}`}>
                <h2 id={`policy-section-${i}`} className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mb-3">
                  {i + 1}. {s.heading}
                </h2>
                {s.paragraphs?.map((p, j) => (
                  <p key={j} className="text-sm text-slate-600 leading-relaxed mb-3">
                    {p}
                  </p>
                ))}
                {s.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 marker:text-teal-500">
                    {s.bullets.map((b, j) => (
                      <li key={j} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-12 p-6 rounded-2xl bg-teal-50 border border-teal-100 text-sm text-slate-700">
            Questions about this policy? Contact our medical support team at{' '}
            <a href="mailto:care@zimedcare.com" className="font-bold text-teal-700 hover:underline">
              care@zimedcare.com
            </a>{' '}
            or call <span className="font-bold text-teal-700">+91 7977336546</span>.
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
