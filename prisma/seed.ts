/**
 * Seeds the database with the mock catalog/content from src/data/mockData.ts.
 * Every row is flagged `isMockData: true` so it can be purged later with
 * `npm run db:cleanup-mock` once real data has been uploaded.
 *
 * Idempotent: it first deletes existing mock rows (isMockData: true) per table,
 * leaving any real data untouched, then re-inserts the seed set.
 */
import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_RENTALS,
  INITIAL_CUSTOMERS,
  INITIAL_BLOG_POSTS,
  INITIAL_FAQS,
  INITIAL_BANNERS,
  INITIAL_ENQUIRIES,
  INITIAL_COUPONS,
  INITIAL_SETTINGS,
  INITIAL_REPAIR_PACKAGES,
  INITIAL_REPAIR_REQUESTS,
} from '../src/data/mockData';

const prisma = new PrismaClient();

// Strip `undefined` values so the object is valid JSON for a jsonb column.
const clean = (o: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(o));

async function main() {
  console.log('🌱 Seeding mock data (isMockData: true)…');

  // Products
  await prisma.product.deleteMany({ where: { isMockData: true } });
  await prisma.product.createMany({
    data: INITIAL_PRODUCTS.map((p) => ({
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      categoryId: p.categoryId,
      type: p.type,
      status: p.status,
      brand: p.brand,
      featured: !!p.featured,
      bestSeller: !!p.bestSeller,
      rating: p.rating ?? 0,
      isMockData: true,
      data: clean(p),
      createdAt: new Date(p.createdAt),
      updatedAt: new Date(p.updatedAt),
    })),
  });
  console.log(`  • ${INITIAL_PRODUCTS.length} products`);

  // Categories
  await prisma.category.deleteMany({ where: { isMockData: true } });
  await prisma.category.createMany({
    data: INITIAL_CATEGORIES.map((c) => ({
      id: c.id,
      slug: c.slug,
      parentId: c.parentId ?? null,
      sortOrder: c.sortOrder ?? 0,
      isActive: c.isActive ?? true,
      isMockData: true,
      data: clean(c),
    })),
  });
  console.log(`  • ${INITIAL_CATEGORIES.length} categories`);

  // Orders
  await prisma.order.deleteMany({ where: { isMockData: true } });
  await prisma.order.createMany({
    data: INITIAL_ORDERS.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerId: o.customerId,
      status: o.status,
      paymentStatus: String(o.paymentStatus),
      isMockData: true,
      data: clean(o),
      createdAt: new Date(o.createdAt),
      updatedAt: new Date(o.updatedAt),
    })),
  });
  console.log(`  • ${INITIAL_ORDERS.length} orders`);

  // Rentals
  await prisma.rental.deleteMany({ where: { isMockData: true } });
  await prisma.rental.createMany({
    data: INITIAL_RENTALS.map((r) => ({
      id: r.id,
      rentalId: r.rentalId,
      orderId: r.orderId,
      customerId: r.customerId,
      productId: r.productId,
      status: r.status,
      isMockData: true,
      data: clean(r),
    })),
  });
  console.log(`  • ${INITIAL_RENTALS.length} rentals`);

  // Customers
  await prisma.customer.deleteMany({ where: { isMockData: true } });
  await prisma.customer.createMany({
    data: INITIAL_CUSTOMERS.map((c) => ({
      id: c.id,
      email: c.email,
      status: c.status ?? 'active',
      isMockData: true,
      data: clean(c),
      createdAt: new Date(c.createdAt),
    })),
    skipDuplicates: true,
  });
  console.log(`  • ${INITIAL_CUSTOMERS.length} customers`);

  // Blog posts
  await prisma.blogPost.deleteMany({ where: { isMockData: true } });
  await prisma.blogPost.createMany({
    data: INITIAL_BLOG_POSTS.map((b) => ({
      id: b.id,
      slug: b.slug,
      status: b.status,
      isMockData: true,
      data: clean(b),
      publishedAt: new Date(b.publishedAt),
    })),
  });
  console.log(`  • ${INITIAL_BLOG_POSTS.length} blog posts`);

  // FAQs
  await prisma.faq.deleteMany({ where: { isMockData: true } });
  await prisma.faq.createMany({
    data: INITIAL_FAQS.map((f) => ({
      id: f.id,
      category: f.category,
      sortOrder: f.sortOrder ?? 0,
      isActive: f.isActive ?? true,
      isMockData: true,
      data: clean(f),
    })),
  });
  console.log(`  • ${INITIAL_FAQS.length} FAQs`);

  // Banners
  await prisma.banner.deleteMany({ where: { isMockData: true } });
  await prisma.banner.createMany({
    data: INITIAL_BANNERS.map((b) => ({
      id: b.id,
      isActive: b.isActive ?? true,
      sortOrder: b.sortOrder ?? 0,
      isMockData: true,
      data: clean(b),
    })),
  });
  console.log(`  • ${INITIAL_BANNERS.length} banners`);

  // Enquiries
  await prisma.enquiry.deleteMany({ where: { isMockData: true } });
  await prisma.enquiry.createMany({
    data: INITIAL_ENQUIRIES.map((e) => ({
      id: e.id,
      status: e.status,
      isMockData: true,
      data: clean(e),
      createdAt: new Date(e.createdAt),
    })),
  });
  console.log(`  • ${INITIAL_ENQUIRIES.length} enquiries`);

  // Coupons
  await prisma.coupon.deleteMany({ where: { isMockData: true } });
  await prisma.coupon.createMany({
    data: INITIAL_COUPONS.map((c) => ({
      id: c.id,
      code: c.code,
      isActive: c.isActive ?? true,
      expiryDate: new Date(c.expiryDate),
      isMockData: true,
      data: clean(c),
    })),
    skipDuplicates: true,
  });
  console.log(`  • ${INITIAL_COUPONS.length} coupons`);

  // Repair requests
  await prisma.repairRequest.deleteMany({ where: { isMockData: true } });
  await prisma.repairRequest.createMany({
    data: INITIAL_REPAIR_REQUESTS.map((r) => ({
      id: r.id,
      ticketNumber: r.ticketNumber,
      status: r.status,
      isMockData: true,
      data: clean(r),
      createdAt: new Date(r.createdAt),
      updatedAt: new Date(r.updatedAt),
    })),
  });
  console.log(`  • ${INITIAL_REPAIR_REQUESTS.length} repair requests`);

  // Repair packages
  await prisma.repairPackage.deleteMany({ where: { isMockData: true } });
  await prisma.repairPackage.createMany({
    data: INITIAL_REPAIR_PACKAGES.map((p) => ({
      id: p.id,
      isMockData: true,
      data: clean(p),
    })),
  });
  console.log(`  • ${INITIAL_REPAIR_PACKAGES.length} repair packages`);

  // Demo users (auth). Credentials match the sign-in page's role presets.
  const demoUsers = [
    { email: 'admin@zimedcare.com', name: 'Dr. Alok Verma', role: 'ADMIN', password: 'admin2026@secure', department: 'Operations HQ' },
    { email: 'staff@zimedcare.com', name: 'Rajesh Sunder', role: 'STAFF', password: 'tech2026@secure', department: 'Biomedical Servicing' },
    { email: 'aarav.malhotra@example.com', name: 'Aarav Malhotra', role: 'CUSTOMER', password: 'patient2026@care', department: null as string | null },
  ];
  await prisma.user.deleteMany({ where: { isMockData: true } });
  for (const u of demoUsers) {
    await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        role: u.role,
        department: u.department,
        passwordHash: await bcrypt.hash(u.password, 12),
        isMockData: true,
      },
    });
  }
  console.log(`  • ${demoUsers.length} users (demo credentials)`);

  // Settings (singleton) — upsert, not flagged (it is configuration, not seed content).
  await prisma.settings.upsert({
    where: { id: 'site' },
    create: { id: 'site', data: clean(INITIAL_SETTINGS) },
    update: { data: clean(INITIAL_SETTINGS) },
  });
  console.log('  • site settings');

  console.log('✅ Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
