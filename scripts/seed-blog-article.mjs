/**
 * Generic blog article seeder.
 * Usage: node scripts/seed-blog-article.mjs scripts/articles/<slug>.mjs
 *
 * The article file must have a default export that is the `data` object
 * (same shape as BlogPost.data in the DB).
 */
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'url';
import path from 'path';

const prisma = new PrismaClient();

const dataFile = process.argv[2];
if (!dataFile) {
  console.error('Usage: node scripts/seed-blog-article.mjs <path-to-article.mjs>');
  process.exit(1);
}

const absolutePath = path.resolve(process.cwd(), dataFile);
const { default: data } = await import(pathToFileURL(absolutePath).href);

const SLUG = data.slug;
if (!SLUG) {
  console.error('Article data must include a slug field.');
  process.exit(1);
}

try {
  const existing = await prisma.blogPost.findUnique({ where: { slug: SLUG } });
  if (existing) {
    console.log('Already exists:', SLUG, '| ID:', existing.id);
    process.exit(0);
  }

  const id = `blog-${Date.now()}`;
  await prisma.blogPost.create({
    data: {
      id,
      slug: SLUG,
      status: data.status ?? 'published',
      isMockData: false,
      data,
      publishedAt: new Date(data.publishedAt),
    },
  });

  console.log('✅ Seeded:', SLUG);
  console.log('   ID :', id);
  console.log('   URL: https://www.zimedcare.com/blog/' + SLUG);
} catch (err) {
  console.error('Error:', err);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
