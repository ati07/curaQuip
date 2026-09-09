/**
 * Deletes ALL seeded mock data (rows where isMockData = true) across every table,
 * leaving real production data intact. Run this once real data has been uploaded:
 *
 *   npm run db:cleanup-mock
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Removing mock data (isMockData: true)…');
  const where = { where: { isMockData: true } } as const;

  const results = {
    products: (await prisma.product.deleteMany(where)).count,
    categories: (await prisma.category.deleteMany(where)).count,
    orders: (await prisma.order.deleteMany(where)).count,
    rentals: (await prisma.rental.deleteMany(where)).count,
    customers: (await prisma.customer.deleteMany(where)).count,
    blogPosts: (await prisma.blogPost.deleteMany(where)).count,
    faqs: (await prisma.faq.deleteMany(where)).count,
    banners: (await prisma.banner.deleteMany(where)).count,
    enquiries: (await prisma.enquiry.deleteMany(where)).count,
    coupons: (await prisma.coupon.deleteMany(where)).count,
    repairRequests: (await prisma.repairRequest.deleteMany(where)).count,
    repairPackages: (await prisma.repairPackage.deleteMany(where)).count,
    users: (await prisma.user.deleteMany(where)).count,
  };

  console.table(results);
  console.log('✅ Mock data removed. Real data was left untouched.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
