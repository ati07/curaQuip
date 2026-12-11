// One-time script to seed the Brave Search monthly usage counter
// with the actual count from the Brave dashboard.
//
// Usage: node scripts/seed-brave-count.mjs
//
// Update ACTUAL_COUNT to match what Brave dashboard shows before running.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ACTUAL_COUNT = 208;        // from Brave dashboard "Requests this month"
const MONTH = '2026-12';         // YYYY-MM of the current billing month

async function main() {
  const settings = await prisma.settings.findUnique({ where: { id: 'site' } });
  const data = (settings?.data ?? {});

  await prisma.settings.upsert({
    where: { id: 'site' },
    update: { data: { ...data, braveUsage: { month: MONTH, count: ACTUAL_COUNT } } },
    create: { id: 'site', data: { braveUsage: { month: MONTH, count: ACTUAL_COUNT } } },
  });

  console.log(`✓ braveUsage seeded: ${MONTH} = ${ACTUAL_COUNT} / 1000`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
