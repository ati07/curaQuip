import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import CategoryPageClient from '@/components/category/CategoryPageClient';

export const revalidate = 3600;

export async function generateStaticParams() {
  const categories = await categoryRepo.getAll();
  return categories
    .filter((c) => c.isActive && c.slug)
    .map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoryRepo.getBySlug(slug);
  if (!category) return { title: 'Category Not Found | Zimedcare' };

  const title =
    category.seo?.metaTitle ||
    `${category.name} — Buy & Rent Medical Equipment in India | Zimedcare`;

  const description =
    category.seo?.metaDescription ||
    `${category.description || `Browse ${category.name} for home care in India.`} ${
      category.productCount ? `${category.productCount} models available` : ''
    } Free delivery & biomedical installation. Rent from ₹999/month.`.trim();

  const canonical = category.seo?.canonicalUrl || `${SITE_URL}/category/${category.slug}`;
  const ogImage = category.seo?.ogImage || category.image || `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      images: [{ url: ogImage, alt: category.name }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const category = await categoryRepo.getBySlug(slug);
  if (!category || !category.isActive) notFound();

  const allProducts = await productRepo.getAll();
  const products = allProducts.filter(
    (p) => p.categoryId === category.id && p.status === 'published'
  );

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Categories', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: category.name, item: `${SITE_URL}/category/${category.slug}` },
    ],
  };

  const faqPageJsonLd = category.faqs && category.faqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: category.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <>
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
      <CategoryPageClient category={category} products={products} />
    </>
  );
}
