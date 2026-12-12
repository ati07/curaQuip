/**
 * Send all remaining drafted (but unsent) outreach emails across all dealer campaigns.
 * 10-second interval between sends.
 *
 * Usage:
 *   node scripts/send-all-remaining.mjs
 *   node scripts/send-all-remaining.mjs --dry-run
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
const DRY_RUN = process.argv.includes('--dry-run');
// Safety cap: run with --limit=N to override (e.g. --limit=100)
const limitArg = process.argv.find(a => a.startsWith('--limit='));
const SEND_LIMIT = limitArg ? parseInt(limitArg.split('=')[1]) : 50;

// Random delay 40–80 s to avoid Hostinger rate-limit / suspension
function randomDelay() {
  return 40_000 + Math.floor(Math.random() * 40_000);
}

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
const OWN_DOMAINS = new Set(['zimedcare.com', 'zimedcare.in']);

function firstEmail(raw) {
  if (!raw) return null;
  for (const part of raw.split(/[;,]/)) {
    const m = part.trim().match(EMAIL_RE);
    if (!m) continue;
    const email = m[0].toLowerCase();
    if (OWN_DOMAINS.has(email.split('@')[1])) continue;
    return email;
  }
  return null;
}

async function sendEmail(to, subject, body) {
  const token     = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const fromName  = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';
  if (!token)     throw new Error('HOSTINGER_SMTP_PASSWORD not set');
  if (!mailboxId) throw new Error('HOSTINGER_MAILBOX_ID not set');
  const res = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${mailboxId}/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: [to], displayName: fromName, subject, text: body }),
  });
  if (res.status === 204) return 'sent';
  throw new Error(`Hostinger ${res.status}: ${await res.text()}`);
}

try {
  const campaigns = await prisma.dealerCampaign.findMany({ orderBy: { createdAt: 'asc' } });

  // Collect all unsent prospects across campaigns
  const queue = [];
  for (const campaign of campaigns) {
    const prospects = await prisma.dealerProspect.findMany({
      where: {
        campaignId:   campaign.id,
        status:       'contact_found',
        contactEmail: { not: null },
        emails:       { some: { type: 'outreach', sentAt: null } },
      },
      include: { emails: { where: { type: 'outreach', sentAt: null } } },
      orderBy: { createdAt: 'asc' },
    });
    for (const p of prospects) {
      queue.push({ campaign, prospect: p, email: p.emails[0] });
    }
  }

  // Deduplicate by resolved email address — keep only first occurrence
  const seenEmails = new Set();
  const dupes = [];
  const deduped = [];
  for (const item of queue) {
    const to = firstEmail(item.prospect.contactEmail);
    if (!to) continue;
    if (seenEmails.has(to)) {
      dupes.push({ name: item.prospect.businessName, email: to });
    } else {
      seenEmails.add(to);
      deduped.push(item);
    }
  }
  queue.length = 0;
  queue.push(...deduped);

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(` Send All Remaining — ${DRY_RUN ? 'DRY RUN' : 'Live'}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  if (dupes.length) {
    console.log(` Duplicates skipped: ${dupes.length}`);
    for (const d of dupes) console.log(`   ⟳ ${d.name} <${d.email}>`);
  }
  // Apply per-run cap
  if (queue.length > SEND_LIMIT) queue.splice(SEND_LIMIT);

  console.log(` Emails in queue : ${queue.length} (capped at ${SEND_LIMIT} — use --limit=N to change)`);
  console.log(` Delay           : 40–80s random between sends`);
  const estMins = Math.ceil((queue.length * 60_000) / 60000);
  console.log(` Est. duration   : ~${estMins} minutes`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

  if (DRY_RUN) {
    for (const { campaign, prospect } of queue) {
      const to = firstEmail(prospect.contactEmail);
      console.log(`  [${campaign.city.toUpperCase()}] ${prospect.businessName} <${to ?? 'NO EMAIL'}>`);
    }
    console.log('\nDry run — no emails sent.');
    process.exit(0);
  }

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < queue.length; i++) {
    const { campaign, prospect, email } = queue[i];
    const toEmail = firstEmail(prospect.contactEmail);
    const prefix = `[${String(i + 1).padStart(3, '0')}/${queue.length}] [${campaign.city.toUpperCase()}]`;

    if (!toEmail) {
      console.log(`  ${prefix} ⚠️  ${prospect.businessName}: no valid email, skipping`);
      continue;
    }

    try {
      await sendEmail(toEmail, email.subject, email.body);
      await prisma.dealerEmail.update({
        where: { id: email.id },
        data:  { sentAt: new Date(), resendId: 'hostinger' },
      });
      await prisma.dealerProspect.update({
        where: { id: prospect.id },
        data:  { status: 'emailed' },
      });
      sent++;
      console.log(`  ${prefix} ✅ ${prospect.businessName} <${toEmail}>`);
    } catch (err) {
      failed++;
      console.log(`  ${prefix} ❌ ${prospect.businessName}: ${err.message}`);
    }

    if (i < queue.length - 1) {
      const delay = randomDelay();
      console.log(`  ⏱  Next in ${Math.round(delay / 1000)}s…`);
      await new Promise(r => setTimeout(r, delay));
    }
  }

  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(` Done: ${sent} sent, ${failed} failed`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

} catch (err) {
  console.error('\n❌ Fatal:', err.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
