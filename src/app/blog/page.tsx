import type { Metadata } from 'next';
import { blogRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import BlogListClient from '@/components/blog/BlogListClient';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Medical Equipment Guides & Clinical Articles | Zimedcare',
  description:
    'Expert buying guides, rental advice, and clinical care tips from certified biomedical engineers. Covering oxygen concentrators, CPAP, BiPAP, and home care equipment.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: 'Medical Equipment Guides & Clinical Articles | Zimedcare',
    description:
      'Expert buying guides, rental advice, and clinical care tips from certified biomedical engineers.',
    type: 'website',
    url: `${SITE_URL}/blog`,
  },
};

export default async function BlogPage() {
  const allPosts = await blogRepo.getAll();
  const posts = allPosts.filter((p) => p.status === 'published');

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Medical Guides', item: `${SITE_URL}/blog` },
    ],
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Zimedcare Medical Equipment Guides',
    url: `${SITE_URL}/blog`,
    numberOfItems: posts.length,
    itemListElement: posts.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/blog/${p.slug}`,
      name: p.title,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <BlogListClient posts={posts} />
    </>
  );
}
