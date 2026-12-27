/**
 * Create the 4 core Zimedcare backlink campaigns in the database.
 * Already-existing campaigns (same name) are skipped — safe to re-run.
 *
 * Usage:
 *   node scripts/seed-bl-campaigns.mjs
 *
 * Does NOT search / scrape / draft — just creates the campaign records.
 * Open each campaign in /admin/backlinks, then run Search → Scrape → Draft → Send.
 */

import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');
for (const line of envFile.split('\n')) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)="?([^"#\n]+)"?/);
  if (m) process.env[m[1]] = m[2].trim();
}

const prisma = new PrismaClient();

// ── Campaign definitions ───────────────────────────────────────────────────────

const CAMPAIGNS = [
  {
    name: 'Home Medical Equipment — Link Inserts (Dec 2026)',
    keyword: 'home medical equipment India',
    goal: 'link_insert',
    template: `Hi,

I came across your article while researching home healthcare in India and found it genuinely useful.

We run Zimedcare — we deliver oxygen concentrators, hospital beds, CPAP and BiPAP machines to patients at home across Mumbai, Pune, Hyderabad and other cities. Free delivery and biomedical setup included.

Your readers looking into home care might find our rental guide useful:
https://www.zimedcare.com/rent

Would you be open to adding it as a resource?

Ibrahim / Zimedcare
+91 7977336546`,
  },
  {
    name: 'Health Blogs — Guest Posts (Dec 2026)',
    keyword: 'oxygen concentrator rental India',
    goal: 'guest_post',
    template: `Hi,

I have been reading your blog — good practical content on home health.

I would like to contribute a guest post. I run Zimedcare, a medical equipment provider in India, and I write about home oxygen therapy, CPAP/BiPAP treatment, and post-surgery home care.

A few article ideas that fit your audience:
- How to choose an oxygen concentrator for home use in India
- CPAP therapy: renting vs buying — what patients need to know
- Setting up a home care environment after hospital discharge

Happy to match your style and word count.

Ibrahim / Zimedcare
+91 7977336546`,
  },
  {
    name: 'Competitor Link Replacement — Warm Outreach (Dec 2026)',
    keyword: 'CPAP machine rental India',
    goal: 'link_insert',
    template: `I noticed you already link to a home medical equipment provider on your page.

Zimedcare does the same thing across 7 Indian cities (Mumbai, Pune, Hyderabad, Bangalore, Delhi, Lucknow, Chennai) with same-day delivery and biomedical setup included.

Would you consider adding us alongside them?

https://www.zimedcare.com/rent

Ibrahim / Zimedcare
+91 7977336546`,
  },
  {
    name: 'Health Resource Pages — Listings (Dec 2026)',
    keyword: 'home healthcare India resources',
    goal: 'resource_page',
    template: `Hi,

I noticed you have a resources section for home health topics.

We run Zimedcare — medical equipment rental and repair across 7 Indian cities. We cover oxygen concentrators, hospital beds, CPAP/BiPAP, ventilators and more. Free home delivery and biomedical installation included.

Would you consider adding us to your list?

https://www.zimedcare.com

Ibrahim / Zimedcare
+91 7977336546`,
  },
];

// ── Main ───────────────────────────────────────────────────────────────────────

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('  ZIMEDCARE — Backlink Campaign Seed');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

try {
  const results = [];

  for (const def of CAMPAIGNS) {
    const existing = await prisma.bLCampaign.findFirst({ where: { name: def.name } });

    if (existing) {
      console.log(`  SKIP   "${def.name}"\n         → already exists (ID: ${existing.id})`);
      results.push({ ...def, id: existing.id, created: false });
      continue;
    }

    const campaign = await prisma.bLCampaign.create({ data: def });
    console.log(`  CREATE "${campaign.name}"\n         → ID: ${campaign.id}`);
    results.push({ ...def, id: campaign.id, created: true });
  }

  const created = results.filter((r) => r.created).length;
  const skipped = results.filter((r) => !r.created).length;

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  ${created} created, ${skipped} skipped`);
  console.log('\n  Review and run each campaign at:');
  for (const r of results) {
    console.log(`    /admin/backlinks/${r.id}`);
    console.log(`    → ${r.name}`);
  }
  console.log('\n  Next steps per campaign:');
  console.log('    1. Open campaign → click Search (finds prospects via Brave)');
  console.log('    2. Click Scrape  (extracts contact emails)');
  console.log('    3. Click Draft   (AI writes personalised emails)');
  console.log('    4. Review drafts in CRM view');
  console.log('    5. Click Send    (5 emails at a time, respects daily limit)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

} catch (err) {
  console.error('\n  ERROR:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
