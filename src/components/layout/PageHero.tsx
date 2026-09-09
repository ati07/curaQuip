'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeroProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  crumbs?: Crumb[];
  children?: React.ReactNode;
}

/**
 * Reusable page header with breadcrumb, eyebrow, title and optional subtitle.
 * Used across the public info/policy pages for a consistent, accessible heading block.
 */
export default function PageHero({ title, subtitle, eyebrow, crumbs = [], children }: PageHeroProps) {
  return (
    <section className="relative bg-gradient-to-b from-teal-950 via-slate-900 to-slate-950 text-white overflow-hidden">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#14b8a6_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {c.href ? (
                    <Link href={c.href} className="hover:text-teal-300 transition-colors">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-slate-200 font-medium">{c.label}</span>
                  )}
                  {i < crumbs.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-600" />}
                </li>
              ))}
            </ol>
          </nav>
        )}

        {eyebrow && (
          <div className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2">{eyebrow}</div>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">{title}</h1>
        {subtitle && (
          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">{subtitle}</p>
        )}
        {children}
      </div>
    </section>
  );
}
