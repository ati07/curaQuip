/**
 * Smoke test for the BL draft AI
 * node scripts/test-draft-ai.mjs
 *
 * Tests:
 * 1. Gemini API key valid + model reachable
 * 2. Prompt returns valid JSON with subject + body
 * 3. DB: how many email_found prospects are waiting for drafts
 * 4. DB: how many already have drafts (unsent)
 */

import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaClient } from '@prisma/client';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');

function envVar(name) {
  return envFile.match(new RegExp(`^${name}=(.+)$`, 'm'))?.[1]?.trim() ?? '';
}

const GEMINI_API_KEY = envVar('GEMINI_API_KEY');
const GEMINI_MODEL   = envVar('GEMINI_MODEL') || 'gemini-2.0-flash-lite';

if (!GEMINI_API_KEY) { console.error('❌ GEMINI_API_KEY not in .env'); process.exit(1); }

const prisma = new PrismaClient();

// ── 1. Gemini smoke test ─────────────────────────────────────────────────────
console.log('\n── 1. Gemini API ────────────────────────────────────────');
console.log(`   Model: ${GEMINI_MODEL}`);
console.log(`   Key  : ${GEMINI_API_KEY.slice(0, 8)}...`);

const TEST_PROMPT = `Write a cold outreach email for Zimedcare — a home healthcare equipment company in Mumbai.

TARGET WEBSITE: healthblog.in
Page title: Home Health Tips
Content: "We cover home health topics including oxygen therapy."

GOAL: The goal is to pitch a guest post contribution to this website.
KEYWORD: oxygen concentrator rental

WRITING STYLE — this is critical:
- Write like a real person, not a marketing email
- 120 to 160 words max
- Sign off as: Ibrahim / Zimedcare\n+91 7977336546
- NEVER write the keyword phrase verbatim
- NEVER use square brackets anywhere

Output ONLY valid JSON, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;

try {
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
  const result = await model.generateContent(TEST_PROMPT);
  const raw = result.response.text().trim();

  console.log(`✅ Gemini responded (${raw.length} chars)`);

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('❌ No JSON found in Gemini response');
    console.log('Raw response:', raw.slice(0, 300));
    process.exit(1);
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.error('❌ JSON.parse failed:', e.message);
    console.log('Raw JSON match:', jsonMatch[0].slice(0, 300));
    process.exit(1);
  }

  if (!parsed.subject || !parsed.body) {
    console.error('❌ Missing subject or body in response');
    console.log('Parsed:', parsed);
    process.exit(1);
  }

  console.log(`✅ Subject: ${parsed.subject}`);
  console.log(`✅ Body preview: ${parsed.body.slice(0, 100)}...`);
} catch (err) {
  console.error('❌ Gemini call failed:', err.message);
  process.exit(1);
}

// ── 2. DB state ──────────────────────────────────────────────────────────────
console.log('\n── 2. DB: prospect pipeline state ──────────────────────');

try {
  const campaigns = await prisma.bLCampaign.findMany({
    where: { status: 'active' },
    select: { id: true, name: true, _count: { select: { prospects: true } } },
  });
  console.log(`   Active campaigns: ${campaigns.length}`);
  for (const c of campaigns) {
    console.log(`   • ${c.name} (${c._count.prospects} prospects)`);
  }

  const needDraft = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
      emails: { none: { type: 'outreach' } },
    },
    select: { id: true, domain: true, contactEmail: true },
  });
  console.log(`\n   Waiting for draft (email_found, no outreach email): ${needDraft.length}`);
  needDraft.slice(0, 5).forEach((p) => console.log(`   • ${p.domain} → ${p.contactEmail}`));

  const hasDraft = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
      emails: { some: { type: 'outreach', sentAt: null } },
    },
    select: { id: true, domain: true },
  });
  console.log(`\n   Has draft but not sent: ${hasDraft.length}`);

  const statusCounts = await prisma.bLProspect.groupBy({
    by: ['status'],
    _count: { id: true },
  });
  console.log('\n   All prospect statuses:');
  statusCounts.forEach((s) => console.log(`   • ${s.status}: ${s._count.id}`));

} catch (err) {
  console.error('❌ DB error:', err.message);
} finally {
  await prisma.$disconnect();
}

console.log('\n── Done ──────────────────────────────────────────────────\n');
