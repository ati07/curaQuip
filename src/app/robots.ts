import type { MetadataRoute } from 'next';
import { SITE_URL } from './sitemap';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/account', '/checkout', '/cart', '/auth', '/signin', '/signup', '/api', '/search', '/wishlist', '/order-success', '/repair/track'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
