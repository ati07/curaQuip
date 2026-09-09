import type { MetadataRoute } from 'next';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES, INITIAL_BLOG_POSTS } from '@/data/mockData';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://curaquip.com').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    '',
    '/shop',
    '/repair',
    '/blog',
    '/about',
    '/contact',
    '/faq',
    '/compare',
    '/wishlist',
    '/terms',
    '/privacy',
    '/shipping',
    '/returns',
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: (path === '' ? 'daily' : 'weekly') as 'daily' | 'weekly',
    priority: path === '' ? 1 : 0.7,
  }));

  const productRoutes = INITIAL_PRODUCTS.filter((p) => p.slug).map((p) => ({
    url: `${SITE_URL}/product/${p.slug}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const categoryRoutes = INITIAL_CATEGORIES.filter((c) => c.slug).map((c) => ({
    url: `${SITE_URL}/category/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  const blogRoutes = INITIAL_BLOG_POSTS.filter((b) => b.slug).map((b) => ({
    url: `${SITE_URL}/blog/${b.slug}`,
    lastModified: b.publishedAt ? new Date(b.publishedAt) : now,
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...productRoutes, ...categoryRoutes, ...blogRoutes];
}
