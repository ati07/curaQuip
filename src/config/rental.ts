// Single source of truth for which city×category combinations are served as rental pages.
// Both page.tsx and sitemap.ts import from here — if they ever diverge, sitemap will
// list URLs that return 404 or vice versa.

export const RENTAL_CITY_SLUGS = [
  'mumbai',
  'pune',
  'lucknow',
  'hyderabad',
  'bangalore',
  'delhi',
  'chennai',
  'ahmedabad',
] as const;

// Priority rental categories with FAQ data. Excludes mask, tubes, wheelchair.
export const RENTAL_CATEGORY_SLUGS = [
  'oxygen-concentrator',
  'hospital-bed',
  'bipap',
  'cpap',
  'portable-ventilator',
  'suction-machine',
  'air-bed',
] as const;

export type RentalCitySlug = typeof RENTAL_CITY_SLUGS[number];
export type RentalCategorySlug = typeof RENTAL_CATEGORY_SLUGS[number];
