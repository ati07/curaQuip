/**
 * Phase 3 smoke test — node scripts/test-bl-phase3.mjs
 * Tests: create campaign → search prospects → scrape emails → verify → cleanup
 */

import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { scrapeContactEmail } from '../src/lib/bl-scraper.ts';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');
const BRAVE_KEY = envFile.match(/^BRAVE_SEARCH_API_KEY=(.+)$/m)?.[1]?.trim();
if (!BRAVE_KEY) { console.error('BRAVE_SEARCH_API_KEY not in .env'); process.exit(1); }

const prisma = new PrismaClient();

function extractDomain(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

async function braveSearch(query) {
  const url = new URL('https://api.search.brave.com/res/v1/web/search');
  url.searchParams.set('q', query);
  url.searchParams.set('count', '5'); // small count for test
  url.searchParams.set('safesearch', 'moderate');
  url.searchParams.set('text_decorations', '0');
  const res = await fetch(url.toString(), {
    headers: { 'Accept': 'application/json', 'X-Subscription-Token': BRAVE_KEY },
  });
  if (!res.ok) throw new Error(`Brave ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.web?.results ?? [];
}

try {
  // 1. Create test campaign
  console.log('\n── 1. Create campaign ───────────────────');
  const campaign = await prisma.bLCampaign.create({
    data: { name: '[Test] Phase3 Scrape Test', keyword: 'oxygen concentrator India', goal: 'guest_post' },
  });
  console.log(`✅ Campaign: ${campaign.id}`);

  // 2. Find prospects via Brave
  console.log('\n── 2. Find prospects (Brave) ────────────');
  const results = await braveSearch(`oxygen concentrator India "write for us"`);
  console.log(`✅ ${results.length} results from Brave`);

  const seen = new Set();
  const toCreate = [];
  for (const r of results) {
    const domain = extractDomain(r.url);
    if (seen.has(domain) || domain.includes('zimedcare')) continue;
    seen.add(domain);
    toCreate.push({ campaignId: campaign.id, url: r.url, domain, title: r.title || null, description: r.description || null });
  }
  if (toCreate.length) await prisma.bLProspect.createMany({ data: toCreate });
  console.log(`✅ ${toCreate.length} prospects saved`);

  // 3. Scrape emails
  console.log('\n── 3. Scrape emails ─────────────────────');
  const prospects = await prisma.bLProspect.findMany({ where: { campaignId: campaign.id } });
  let found = 0;
  for (const p of prospects) {
    process.stdout.write(`   Scraping ${p.domain}… `);
    const { email, source } = await scrapeContactEmail(p.url, p.domain);
    if (email) {
      await prisma.bLProspect.update({
        where: { id: p.id },
        data: { contactEmail: email, siteContent: source, status: 'email_found' },
      });
      console.log(`✅ ${email}`);
      found++;
    } else {
      console.log('— no email found');
    }
  }

  // 4. Verify
  console.log('\n── 4. Verify ────────────────────────────');
  const withEmail = await prisma.bLProspect.findMany({
    where: { campaignId: campaign.id, status: 'email_found' },
  });
  console.log(`✅ ${withEmail.length}/${prospects.length} prospects have emails`);
  withEmail.forEach((p) => console.log(`   ${p.domain} → ${p.contactEmail}`));

  // 5. Cleanup
  console.log('\n── 5. Cleanup ───────────────────────────');
  await prisma.bLCampaign.delete({ where: { id: campaign.id } });
  console.log('✅ Cleaned up');

  const pass = prospects.length > 0;
  console.log(pass ? '\n✅ PASS — Phase 3 working\n' : '\n❌ FAIL — no prospects to scrape\n');
  if (!pass) process.exit(1);

} catch (err) {
  console.error('❌ Error:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
