/**
 * Run a full backlink campaign: search → scrape → AI draft
 * node scripts/run-first-campaign.mjs
 *
 * Does NOT send emails — review drafts in /admin/backlinks first, then hit Send All.
 */

import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { scrapeContactEmail } from '../src/lib/bl-scraper.ts';
import { generateText } from '../src/lib/gbp-ai.ts';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');
for (const line of envFile.split('\n')) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)="?([^"#\n]+)"?/);
  if (m) process.env[m[1]] = m[2].trim();
}

const prisma = new PrismaClient();

// ── Config ────────────────────────────────────────────────────────────────
const CAMPAIGN = {
  name: 'Zimedcare Guest Post — Oxygen Concentrator India',
  keyword: 'oxygen concentrator India',
  goal: 'guest_post',
  template: null,
};

const GOAL_SUFFIXES = {
  guest_post:    ['"write for us"', '"guest post"', '"contribute"', '"submit a post"', '"become a contributor"'],
  link_insert:   ['"resources"', '"useful links"', '"recommended sites"', '"further reading"', '"external links"'],
  resource_page: ['"best tools"', '"top sites"', '"recommended resources"', '"tools and resources"', '"useful websites"'],
  broken_link:   ['"resources"', '"links"', '"useful sites"', '"external resources"', '"related links"'],
};

const GOAL_CONTEXT = {
  guest_post:    'The goal is to pitch a guest post contribution to this website.',
  link_insert:   'The goal is to suggest adding a link to our website on a relevant page of theirs.',
  resource_page: 'The goal is to get our website listed on their resources or tools page.',
  broken_link:   'The goal is to suggest replacing a broken link on their site with our URL.',
};

// ── Brave Search ──────────────────────────────────────────────────────────
async function braveSearch(query, count = 10) {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw new Error('BRAVE_SEARCH_API_KEY not set');
  const url = new URL('https://api.search.brave.com/res/v1/web/search');
  url.searchParams.set('q', query);
  url.searchParams.set('count', String(count));
  url.searchParams.set('safesearch', 'moderate');
  url.searchParams.set('text_decorations', '0');
  const res = await fetch(url.toString(), {
    headers: { 'Accept': 'application/json', 'Accept-Encoding': 'gzip', 'X-Subscription-Token': key },
  });
  if (!res.ok) throw new Error(`Brave ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.web?.results ?? [];
}

function extractDomain(rawUrl) {
  try { return new URL(rawUrl).hostname.replace(/^www\./, ''); } catch { return rawUrl; }
}

// ── Site snippet for draft prompt ─────────────────────────────────────────
async function fetchSiteSnippet(url) {
  try {
    const { load } = await import('cheerio');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Accept': 'text/html' },
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = await res.text();
    const $ = load(html);
    $('script, style, noscript, header, footer, nav').remove();
    return ($('article, main').first().text() || $('body').text()).replace(/\s+/g, ' ').trim().slice(0, 600);
  } catch { return ''; }
}

function buildPrompt({ domain, title, siteSnippet, keyword, goal, template }) {
  return `You are writing a cold outreach email on behalf of Zimedcare — a medical equipment provider in Mumbai, India, specialising in oxygen concentrators, CPAP/BiPAP machines, and home healthcare equipment.

TARGET WEBSITE:
- Domain: ${domain}
- Page title: ${title ?? '(unknown)'}
- Content snippet: ${siteSnippet ? `"${siteSnippet.slice(0, 400)}"` : '(not available)'}

OUTREACH GOAL: ${GOAL_CONTEXT[goal] ?? goal}
KEYWORD: ${keyword}
${template ? `\nSTARTING TEMPLATE (adapt, don't copy verbatim):\n${template}` : ''}

INSTRUCTIONS:
- Write a short, genuine, personalised cold outreach email (120–180 words max)
- Reference something specific about their site to show you read it
- Keep the tone professional but warm — not robotic
- Do NOT use hollow phrases like "I hope this finds you well" or "I came across your amazing website"
- Do NOT mention AI or that this was generated
- Sign off as: Atiur / Zimedcare — never use placeholders like [Your Name]
- End with a clear, low-pressure call to action
- Output ONLY valid JSON in this exact format with no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;
}

// ── Main ──────────────────────────────────────────────────────────────────
try {
  // ── Phase 1: Create campaign ───────────────────────────────────────────
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' ZIMEDCARE — First Backlink Campaign');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const campaign = await prisma.bLCampaign.create({ data: CAMPAIGN });
  console.log(`✅ Campaign created: "${campaign.name}" (ID: ${campaign.id})\n`);

  // ── Phase 2: Brave Search ──────────────────────────────────────────────
  console.log('── PHASE 2: Finding Opportunities ───────────────────────────');
  const suffixes = GOAL_SUFFIXES[campaign.goal];
  const seen = new Set(['zimedcare.com', 'zimedcare.in']);
  const toCreate = [];

  for (const suffix of suffixes) {
    const query = `${campaign.keyword} ${suffix}`;
    process.stdout.write(`  Searching: ${query} … `);
    try {
      const results = await braveSearch(query, 10);
      let added = 0;
      for (const r of results) {
        const domain = extractDomain(r.url);
        if (seen.has(domain) || domain.includes('zimedcare')) continue;
        seen.add(domain);
        toCreate.push({ campaignId: campaign.id, url: r.url, domain, title: r.title || null, description: r.description || null });
        added++;
      }
      console.log(`${results.length} results, ${added} new`);
    } catch (err) {
      console.log(`FAILED — ${err.message}`);
    }
  }

  if (!toCreate.length) {
    console.log('\n❌ No prospects found — check BRAVE_SEARCH_API_KEY');
    process.exit(1);
  }

  await prisma.bLProspect.createMany({ data: toCreate });
  console.log(`\n✅ ${toCreate.length} prospects saved\n`);

  // ── Phase 3: Scrape emails ─────────────────────────────────────────────
  console.log('── PHASE 3: Extracting Emails ────────────────────────────────');
  const prospects = await prisma.bLProspect.findMany({
    where: { campaignId: campaign.id, status: 'discovered' },
  });

  let found = 0;
  for (const p of prospects) {
    process.stdout.write(`  ${p.domain} … `);
    try {
      const { email, source } = await scrapeContactEmail(p.url, p.domain);
      if (email) {
        await prisma.bLProspect.update({
          where: { id: p.id },
          data: { contactEmail: email, status: 'email_found' },
        });
        console.log(`✅ ${email} (from ${source.replace(p.url, '').slice(0, 30) || 'homepage'})`);
        found++;
      } else {
        console.log('— no email found');
      }
    } catch (err) {
      console.log(`FAILED — ${err.message}`);
    }
  }
  console.log(`\n✅ Emails found: ${found}/${prospects.length} (${Math.round(found / prospects.length * 100)}%)\n`);

  // ── Phase 4: AI email drafts ───────────────────────────────────────────
  console.log('── PHASE 4: Generating AI Drafts ─────────────────────────────');
  const readyProspects = await prisma.bLProspect.findMany({
    where: { campaignId: campaign.id, status: 'email_found' },
  });

  let drafted = 0;
  let draftFailed = 0;

  for (const p of readyProspects) {
    process.stdout.write(`  Drafting for ${p.domain} … `);
    try {
      const siteSnippet = await fetchSiteSnippet(p.url);
      const prompt = buildPrompt({ domain: p.domain, title: p.title, siteSnippet, keyword: campaign.keyword, goal: campaign.goal, template: campaign.template });
      const raw = await generateText(prompt, 'gemini');
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');
      const parsed = JSON.parse(jsonMatch[0]);
      const subject = parsed.subject;
      const body = parsed.body.replace(/&#10;/g, '\n').replace(/&#13;/g, '');
      if (!subject || !body) throw new Error('Missing subject or body');
      await prisma.bLEmail.create({
        data: { prospectId: p.id, subject: subject.trim(), body: body.trim(), type: 'outreach' },
      });
      console.log(`✅ "${subject.slice(0, 55)}"`);
      drafted++;
    } catch (err) {
      console.log(`FAILED — ${err.message}`);
      draftFailed++;
    }
  }

  // ── Summary ───────────────────────────────────────────────────────────
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' CAMPAIGN READY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  Prospects found  : ${toCreate.length}`);
  console.log(`  Emails scraped   : ${found}`);
  console.log(`  AI drafts ready  : ${drafted}${draftFailed > 0 ? ` (${draftFailed} failed)` : ''}`);
  console.log(`\n  Review at: http://localhost:3000/admin/backlinks/${campaign.id}`);
  console.log('  Then click "Send All" when you are happy with the drafts.');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

} catch (err) {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
