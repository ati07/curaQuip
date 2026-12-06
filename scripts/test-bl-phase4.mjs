/**
 * Phase 4 smoke test — node scripts/test-bl-phase4.mjs
 * Tests: seed a prospect with known email → AI draft → verify subject+body → cleanup
 */

import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { generateText } from '../src/lib/gbp-ai.ts';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');

// Load env vars needed by gbp-ai
for (const line of envFile.split('\n')) {
  const m = line.match(/^([A-Z_]+)="?([^"#\n]+)"?/);
  if (m) process.env[m[1]] = m[2].trim();
}

const prisma = new PrismaClient();

try {
  // 1. Create campaign + prospect with known email
  console.log('\n── 1. Seed test data ────────────────────');
  const campaign = await prisma.bLCampaign.create({
    data: {
      name: '[Test] Phase4 AI Draft',
      keyword: 'oxygen concentrator India',
      goal: 'guest_post',
      template: 'Subject: Guest post idea for [Site Name]\n\nHi, I\'d love to contribute a guest post about home oxygen therapy for Indian patients.',
    },
  });
  const prospect = await prisma.bLProspect.create({
    data: {
      campaignId: campaign.id,
      url: 'https://thriveglobal.com/write-for-us/',
      domain: 'thriveglobal.com',
      title: 'Write for Us — Thrive Global',
      contactEmail: 'press@thriveglobal.com',
      status: 'email_found',
    },
  });
  console.log(`✅ Campaign + prospect seeded (${prospect.domain})`);

  // 2. Call Gemini directly
  console.log('\n── 2. Generate AI email draft ───────────');
  const prompt = `You are writing a cold outreach email on behalf of Zimedcare — a medical equipment provider in Mumbai, India, specialising in oxygen concentrators, CPAP/BiPAP machines, and home healthcare equipment.

TARGET WEBSITE:
- Domain: thriveglobal.com
- Page title: Write for Us — Thrive Global
- Content snippet: "Thrive Global is a behavior change media and technology company. We publish articles on wellness, productivity and health."

OUTREACH GOAL: The goal is to pitch a guest post contribution to this website.
KEYWORD: oxygen concentrator India

INSTRUCTIONS:
- Write a short, genuine, personalised cold outreach email (120–180 words max)
- Reference something specific about their site to show you read it
- Keep the tone professional but warm
- Do NOT use hollow phrases like "I hope this finds you well"
- End with a clear, low-pressure call to action
- Output ONLY valid JSON: {"subject":"<subject>","body":"<body — use \\n for line breaks>"}`;

  const raw = await generateText(prompt, 'gemini');
  console.log('Raw Gemini response:', raw.slice(0, 200));

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('No JSON in Gemini response');
  const { subject, body } = JSON.parse(jsonMatch[0]);
  if (!subject || !body) throw new Error('Missing subject or body');
  console.log(`✅ Subject: "${subject}"`);
  console.log(`✅ Body preview: "${body.slice(0, 120)}…"`);

  // 3. Save to DB
  console.log('\n── 3. Save draft to DB ──────────────────');
  const email = await prisma.bLEmail.create({
    data: { prospectId: prospect.id, subject, body, type: 'outreach' },
  });
  console.log(`✅ BLEmail saved: ${email.id}`);

  // 4. Verify
  console.log('\n── 4. Verify ────────────────────────────');
  const saved = await prisma.bLEmail.findUnique({ where: { id: email.id } });
  console.log(saved ? '✅ Email confirmed in DB' : '❌ Not found in DB');

  // 5. Cleanup
  console.log('\n── 5. Cleanup ───────────────────────────');
  await prisma.bLCampaign.delete({ where: { id: campaign.id } });
  console.log('✅ Cleaned up');

  console.log('\n✅ PASS — Phase 4 AI email generation working\n');

} catch (err) {
  console.error('❌ Error:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
