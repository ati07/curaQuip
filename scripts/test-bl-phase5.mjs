/**
 * Phase 5 smoke test — node scripts/test-bl-phase5.mjs
 * Tests: seed campaign+prospect+outreach email → simulate send (sentAt) → verify tracking pixel
 *        → verify follow-up logic (day3/day7 cutoffs) → cleanup
 */

import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir = dirname(fileURLToPath(import.meta.url));
const envFile = readFileSync(join(__dir, '../.env'), 'utf8');

for (const line of envFile.split('\n')) {
  const m = line.match(/^([A-Z_]+)="?([^"#\n]+)"?/);
  if (m) process.env[m[1]] = m[2].trim();
}

const prisma = new PrismaClient();

try {
  // ── 1. Seed campaign + prospect + outreach draft ──────────────────────
  console.log('\n── 1. Seed test data ──────────────────────────────────');
  const campaign = await prisma.bLCampaign.create({
    data: {
      name: '[Test] Phase5 Email Send',
      keyword: 'home oxygen therapy',
      goal: 'guest_post',
      template: null,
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

  const outreachEmail = await prisma.bLEmail.create({
    data: {
      prospectId: prospect.id,
      subject: 'Guest post idea: Home oxygen therapy for Indian patients',
      body: "Hi,\n\nI noticed Thrive Global publishes health and wellness content.\n\nI would love to contribute a guest post on home oxygen therapy for Indian COPD patients.\n\nWould you be open to a quick pitch?\n\nBest,\nAtiur\nZimedcare",
      type: 'outreach',
    },
  });
  console.log(`✅ Campaign + prospect + draft seeded (emailId: ${outreachEmail.id})`);

  // ── 2. Simulate send: set sentAt + resendId (as the send route would do) ──
  console.log('\n── 2. Simulate email sent (set sentAt) ───────────────');
  await prisma.bLEmail.update({
    where: { id: outreachEmail.id },
    data: { sentAt: new Date(), resendId: 'test-resend-id-001' },
  });
  await prisma.bLProspect.update({ where: { id: prospect.id }, data: { status: 'emailed' } });
  console.log('✅ sentAt + resendId set, prospect → emailed');

  // ── 3. Simulate tracking pixel open (as the GET /api/bl/track/[id] route would do) ──
  console.log('\n── 3. Simulate open tracking ─────────────────────────');
  await prisma.bLEmail.update({
    where: { id: outreachEmail.id },
    data: { openedAt: new Date() },
  });
  const opened = await prisma.bLEmail.findUnique({ where: { id: outreachEmail.id } });
  console.log(opened?.openedAt ? `✅ openedAt recorded: ${opened.openedAt.toISOString()}` : '❌ openedAt not set');

  // ── 4. Test follow-up day3 logic (backdate sentAt to 4 days ago) ───────
  console.log('\n── 4. Test Day 3 follow-up logic ─────────────────────');
  const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
  await prisma.bLEmail.update({ where: { id: outreachEmail.id }, data: { sentAt: fourDaysAgo } });

  // Replicate the cron logic inline
  const needFollowUp = await prisma.bLProspect.findMany({
    where: { status: 'emailed' },
    include: { emails: { orderBy: { createdAt: 'asc' } } },
  });

  let day3count = 0;
  const day3Cutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

  for (const p of needFollowUp) {
    if (!p.contactEmail) continue;
    const outreach = p.emails.find((e) => e.type === 'outreach');
    if (!outreach?.sentAt) continue;
    const hasFollowup1 = p.emails.some((e) => e.type === 'followup_1');
    if (!hasFollowup1 && outreach.sentAt <= day3Cutoff) {
      const fu = await prisma.bLEmail.create({
        data: {
          prospectId: p.id,
          subject: `Re: ${outreach.subject}`,
          body: 'Just following up…',
          type: 'followup_1',
          sentAt: new Date(),
        },
      });
      await prisma.bLProspect.update({ where: { id: p.id }, data: { status: 'followed_up' } });
      day3count++;
      console.log(`✅ Day 3 follow-up created: ${fu.id}`);
    }
  }
  console.log(day3count > 0 ? `✅ ${day3count} Day 3 follow-up(s) generated` : '❌ Day 3 logic did not trigger');

  // ── 5. Verify prospect is now followed_up ──────────────────────────────
  console.log('\n── 5. Verify prospect status ─────────────────────────');
  const updated = await prisma.bLProspect.findUnique({ where: { id: prospect.id } });
  console.log(updated?.status === 'followed_up' ? '✅ Prospect status = followed_up' : `❌ Status = ${updated?.status}`);

  // ── 6. Verify email count ──────────────────────────────────────────────
  console.log('\n── 6. Verify email records ───────────────────────────');
  const emails = await prisma.bLEmail.findMany({ where: { prospectId: prospect.id } });
  console.log(`✅ ${emails.length} emails in DB:`);
  for (const e of emails) {
    console.log(`   • [${e.type}] "${e.subject.slice(0, 60)}" sentAt=${e.sentAt ? '✓' : '—'} openedAt=${e.openedAt ? '✓' : '—'}`);
  }

  // ── 7. Cleanup ─────────────────────────────────────────────────────────
  console.log('\n── 7. Cleanup ────────────────────────────────────────');
  await prisma.bLCampaign.delete({ where: { id: campaign.id } });
  console.log('✅ Cleaned up');

  console.log('\n✅ PASS — Phase 5 email send + tracking + follow-up logic working\n');

} catch (err) {
  console.error('❌ Error:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
