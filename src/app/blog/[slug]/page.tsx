'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { BlogPost } from '@/types';
import { BlogService } from '@/services';
import {
  Calendar,
  Clock,
  ArrowLeft,
  Share2,
  Bookmark,
  CheckCircle2,
  Stethoscope,
  PhoneCall,
  Sparkles,
} from 'lucide-react';

export default function BlogPostDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [post, setPost] = useState<BlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const all = await BlogService.getAll();
      const current = all.find((p) => p.slug === slug);
      if (current) {
        setPost(current);
        setRelatedPosts(all.filter((p) => p.id !== current.id).slice(0, 2));
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-16 w-full text-center">
          <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-16 w-full text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-4">Article Not Found</h1>
          <p className="text-xs text-slate-600 mb-6">The requested clinical guide could not be located.</p>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Guides
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.featuredImage ? [post.featuredImage] : undefined,
    datePublished: post.publishedAt,
    author: { '@type': 'Person', name: post.author?.name || 'Zimedcare Medical Team' },
    publisher: {
      '@type': 'Organization',
      name: 'Zimedcare Medical',
    },
    keywords: post.tags?.join(', '),
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        {/* Breadcrumb & Back */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
          >
            <ArrowLeft className="w-4 h-4" /> Back to All Guides
          </Link>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {post.tags[0] || 'Care Article'}
          </span>
        </div>

        {/* Header Content */}
        <div className="space-y-4 mb-8">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-black">
                {post.author.name.charAt(0)}
              </div>
              <div>
                <div className="font-bold text-slate-900">{post.author.name}</div>
                <div className="text-[11px] text-slate-500">{post.author.role || 'Biomedical Advisory'}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {post.publishedAt}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {post.readingTime}
              </span>
            </div>
          </div>
        </div>

        {/* Featured Image */}
        <div className="relative aspect-16/9 rounded-3xl overflow-hidden mb-10 shadow-sm border border-slate-200">
          <Image
            src={post.featuredImage}
            alt={post.title}
            fill
            className="object-cover"
            priority
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Content Body */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
          <div className="font-medium text-slate-900 text-base border-l-4 border-teal-600 pl-4 py-1 italic bg-teal-50/50 rounded-r-xl">
            {post.excerpt}
          </div>

          <div className="prose prose-slate max-w-none text-xs sm:text-sm whitespace-pre-line space-y-4">
            {post.content}
          </div>

          {/* Clinical Disclaimer Callout */}
          <div className="mt-8 p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
            <Stethoscope className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Medical Device Advisory:</strong> The information in this guide is
              prepared in consultation with biomedical equipment technicians and respiratory therapists. Always
              consult the treating physician for specific flow-rates, pressure titrations, and device settings.
            </div>
          </div>

          {/* Tags */}
          <div className="pt-6 border-t border-slate-100 flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500">Tags:</span>
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Care Concierge Banner */}
        <div className="my-10 bg-slate-900 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-2 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" /> 24/7 Clinical Equipment Assistance
            </div>
            <h3 className="text-lg font-bold">Need assistance choosing the right model for home care?</h3>
            <p className="text-xs text-slate-300">
              Speak directly to our biomedical equipment specialists for immediate recommendation.
            </p>
          </div>
          <a
            href="tel:+917977336546"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shrink-0 shadow-xs"
          >
            <PhoneCall className="w-4 h-4" /> Call +91 7977336546
          </a>
        </div>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Recommended Reading</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map((r) => (
                <Link
                  key={r.id}
                  href={`/blog/${r.slug}`}
                  className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-500 transition-all shadow-xs flex gap-4 items-center group"
                >
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <Image
                      src={r.featuredImage}
                      alt={r.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2">
                      {r.title}
                    </h3>
                    <span className="text-[10px] text-slate-400 mt-1 block">{r.readingTime}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
