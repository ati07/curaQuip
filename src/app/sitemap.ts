import type { MetadataRoute } from 'next';
import { productRepo, categoryRepo, blogRepo } from '@/lib/repositories';
import { CITIES } from '@/data/cities';
import { RENTAL_CITY_SLUGS, RENTAL_CATEGORY_SLUGS, REPAIR_CITY_SLUGS } from '@/config/rental';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zimedcare.com').replace(/\/$/, '');

// Rebuild the sitemap from the live catalog at most once an hour so products,
// categories, and posts added via the admin appear without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes = [
    '',
    '/shop',
    '/buy',
    '/rent',
    '/repair',
    '/blog',
    '/location',
    '/about',
    '/contact',
    '/faq',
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

  const [products, categories, posts, brands] = await Promise.all([
    productRepo.getAll(),
    categoryRepo.getAll(),
    blogRepo.getAll(),
    productRepo.getBrands(),
  ]);

  const productRoutes = products
    .filter((p) => p.slug && p.status !== 'draft' && p.status !== 'archived' && !p.noIndex)
    .map((p) => ({
      url: `${SITE_URL}/product/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

  const categoryRoutes = categories
    .filter((c) => c.slug && c.isActive)
    .map((c) => ({
      url: `${SITE_URL}/category/${c.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

  const blogRoutes = posts
    .filter((b) => b.slug && b.status === 'published')
    .map((b) => ({
      url: `${SITE_URL}/blog/${b.slug}`,
      lastModified: b.updatedAt ? new Date(b.updatedAt) : b.publishedAt ? new Date(b.publishedAt) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }));

  const brandRepairRoutes = brands.map((b) => ({
    url: `${SITE_URL}/repair/brand/${encodeURIComponent(b)}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.75,
  }));

  const buyCategoryRoutes = categories
    .filter((c) => c.isActive && c.slug)
    .map((c) => ({
      url: `${SITE_URL}/buy/${c.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    }));

  const cityRoutes = CITIES.flatMap((c) => [
    { url: `${SITE_URL}/location/${c.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${SITE_URL}/location/${c.slug}/rent`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${SITE_URL}/location/${c.slug}/repair`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${SITE_URL}/location/${c.slug}/buy`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 },
  ]);

  // Repair pages: 4 confirmed cities × all active categories — must match REPAIR_CITY_SLUGS
  const repairCitiesList = CITIES.filter((c) => REPAIR_CITY_SLUGS.includes(c.slug as typeof REPAIR_CITY_SLUGS[number]));
  const repairCategoryRoutes = repairCitiesList.flatMap((c) =>
    categories
      .filter((cat) => cat.isActive && cat.slug)
      .map((cat) => ({
        url: `${SITE_URL}/location/${c.slug}/repair/${cat.slug}`,
        lastModified: now,
        changeFrequency: 'monthly' as const,
        priority: 0.65,
      }))
  );

  // Rent pages: 7 cities × 7 priority categories — must match rental.ts exactly
  const rentalCitiesList = CITIES.filter((c) => RENTAL_CITY_SLUGS.includes(c.slug as typeof RENTAL_CITY_SLUGS[number]));
  const rentalCategoryRoutes = rentalCitiesList.flatMap((c) =>
    RENTAL_CATEGORY_SLUGS.map((catSlug) => ({
      url: `${SITE_URL}/location/${c.slug}/rent/${catSlug}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    }))
  );
  const cityCategoryRoutes = [...repairCategoryRoutes, ...rentalCategoryRoutes];

  return [...staticRoutes, ...productRoutes, ...categoryRoutes, ...buyCategoryRoutes, ...blogRoutes, ...brandRepairRoutes, ...cityRoutes, ...cityCategoryRoutes];
}
