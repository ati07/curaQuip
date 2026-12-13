import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { blogRepo, productRepo, categoryRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import {
  Calendar,
  Clock,
  ArrowLeft,
  CheckCircle2,
  Stethoscope,
  PhoneCall,
  Sparkles,
  ShoppingCart,
} from 'lucide-react';
import TrackedLink from '@/components/ui/TrackedLink';

export const revalidate = 3600;
export const dynamicParams = true;

const TAG_TO_CATEGORY_SLUG: Record<string, string> = {
  'oxygen concentrator': 'oxygen-concentrator',
  'oxygen therapy': 'oxygen-concentrator',
  'portable oxygen': 'oxygen-concentrator',
  'copd': 'oxygen-concentrator',
  'respiratory care': 'oxygen-concentrator',
  'cpap': 'cpap',
  'pap therapy': 'cpap',
  'sleep apnea': 'cpap',
  'bipap': 'bipap',
  'vpap': 'bipap',
  'hospital bed': 'hospital-bed',
  'fowler bed': 'hospital-bed',
  'electric bed': 'hospital-bed',
  'wheelchair': 'wheelchair',
  'ventilator': 'portable-ventilator',
  'suction machine': 'suction-machine',
  'air bed': 'air-bed',
  'anti-decubitus': 'air-bed',
};

export async function generateStaticParams() {
  const posts = await blogRepo.getAll();
  return posts
    .filter((p) => p.status === 'published' && p.slug)
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const post = await blogRepo.getBySlug(slug);
  if (!post) return { title: 'Article Not Found | Zimedcare' };

  const title = post.seo?.metaTitle || `${post.title} | Zimedcare Guides`;
  const description = post.seo?.metaDescription || post.excerpt;
  const canonical = post.seo?.canonicalUrl || `${SITE_URL}/blog/${post.slug}`;
  const ogImage = post.seo?.ogImage || post.featuredImage || `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'article',
      url: canonical,
      siteName: 'Zimedcare',
      images: [{ url: ogImage, alt: post.title }],
      publishedTime: post.publishedAt,
      authors: [post.author?.name || 'Zimedcare Team'],
      tags: post.tags,
    },
    twitter: { card: 'summary_large_image', title, description, images: [ogImage] },
  };
}

export default async function BlogPostDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const post = await blogRepo.getBySlug(slug);
  if (!post || post.status !== 'published') notFound();

  const [allPosts, allProducts, allCategories] = await Promise.all([
    blogRepo.getAll(),
    productRepo.getAll(),
    categoryRepo.getAll(),
  ]);

  const relatedPosts = allPosts
    .filter((p) => p.id !== post.id && p.status === 'published')
    .slice(0, 2);

  // Map article tags to category slugs
  const matchedCategorySlugs = new Set<string>();
  for (const tag of post.tags) {
    const catSlug = TAG_TO_CATEGORY_SLUG[tag.toLowerCase()];
    if (catSlug) matchedCategorySlugs.add(catSlug);
  }
  const matchedCategoryIds = allCategories
    .filter((c) => matchedCategorySlugs.has(c.slug))
    .map((c) => c.id);
  const recommendedProducts = allProducts
    .filter((p) => p.status === 'published' && matchedCategoryIds.includes(p.categoryId))
    .slice(0, 4);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.featuredImage ? [post.featuredImage] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author?.name || 'Zimedcare Team',
      jobTitle: post.author?.role || 'Biomedical Advisory',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Zimedcare',
      url: SITE_URL,
      areaServed: ['Mumbai', 'Pune', 'Lucknow'],
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${post.slug}` },
    keywords: post.tags?.join(', '),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Medical Guides', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_URL}/blog/${post.slug}` },
    ],
  };

  const faqPageJsonLd = post.faqs && post.faqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: post.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      }
    : null;

  const howToJsonLd = post.howTo && post.howTo.step && post.howTo.step.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: post.howTo.name,
        description: post.howTo.description,
        step: post.howTo.step.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: s.name,
          text: s.text,
        })),
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd) }}
        />
      )}
      {howToJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
        />
      )}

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
                {post.updatedAt ? `Updated ${post.updatedAt}` : post.publishedAt}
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

          <div className="prose prose-slate prose-headings:text-slate-900 prose-h1:text-2xl prose-h2:text-xl prose-h2:font-bold prose-h3:text-lg prose-p:text-slate-700 prose-strong:text-slate-900 prose-a:text-teal-700 prose-ul:list-disc prose-ol:list-decimal prose-table:text-xs prose-th:bg-slate-100 prose-th:font-bold max-w-none text-xs sm:text-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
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

          {/* Author Bio */}
          {post.author.bio && (
            <div className="mt-8 p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-black text-lg shrink-0">
                {post.author.name.charAt(0)}
              </div>
              <div>
                <div className="text-[10px] font-bold text-teal-600 uppercase tracking-wider mb-0.5">About the Author</div>
                <div className="font-bold text-slate-900 text-sm">{post.author.name}</div>
                <div className="text-xs text-slate-500 font-medium mb-2">{post.author.role}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{post.author.bio}</p>
              </div>
            </div>
          )}

          {/* FAQs (if any) */}
          {post.faqs && post.faqs.length > 0 && (
            <div className="mt-8 pt-8 border-t border-slate-100 space-y-3">
              <h2 className="text-lg font-black text-slate-900">Frequently Asked Questions</h2>
              <div className="space-y-2">
                {post.faqs.map((faq, i) => (
                  <details key={i} className="group rounded-2xl border border-slate-200 overflow-hidden">
                    <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none font-bold text-sm text-slate-900 hover:bg-slate-50 transition-colors">
                      {faq.question}
                      <span className="shrink-0 text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div className="px-5 pb-5 pt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}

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

        {/* Recommended Equipment */}
        {recommendedProducts.length > 0 && (
          <div className="my-8 p-6 rounded-3xl bg-white border border-teal-200 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <ShoppingCart className="w-4 h-4 text-teal-700" />
              <h2 className="text-base font-black text-slate-900">Equipment Mentioned in This Article</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recommendedProducts.map((p) => {
                const hasBuy = p.purchase?.enabled && p.purchase?.salePrice > 0;
                const hasRent = p.rental?.enabled && p.rental?.monthly;
                return (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 hover:border-teal-500 hover:shadow-sm transition-all group"
                  >
                    {p.images?.[0]?.url && (
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <Image src={p.images[0].url} alt={p.name} fill sizes="56px" className="object-cover group-hover:scale-105 transition-transform" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 group-hover:text-teal-800 line-clamp-1 transition-colors">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{p.brand}</div>
                      {(hasBuy || hasRent) && (
                        <div className="text-[11px] font-bold text-teal-700 mt-0.5">
                          {hasBuy && `Buy ₹${p.purchase.salePrice.toLocaleString('en-IN')}`}
                          {hasBuy && hasRent && ' · '}
                          {hasRent && `Rent ₹${p.rental!.monthly!.toLocaleString('en-IN')}/mo`}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Free delivery & biomedical installation.{' '}
              <Link href="/shop" className="text-teal-700 font-bold hover:underline">Browse all medical equipment →</Link>
            </p>
          </div>
        )}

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
          <TrackedLink
            href="tel:+917977336546"
            event="phone_click"
            params={{ source: 'blog_cta', slug: post.slug }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors shrink-0 shadow-xs"
          >
            <PhoneCall className="w-4 h-4" /> Call +91 7977336546
          </TrackedLink>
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
