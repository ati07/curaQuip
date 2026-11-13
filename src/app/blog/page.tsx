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
  return <BlogListClient posts={posts} />;
}
