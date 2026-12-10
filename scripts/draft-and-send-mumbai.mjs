/**
 * Draft (using Claude Code-written templates) and send 50 outreach emails
 * to Mumbai oxygen concentrator dealer prospects.
 *
 * Usage:
 *   node scripts/draft-and-send-mumbai.mjs
 *   node scripts/draft-and-send-mumbai.mjs --dry-run   # draft only, no send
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
const SEND_LIMIT = 50;
const MUMBAI_CAMPAIGN_ID = 'cmxgjy81s0000ficocdfxx030';

// ── Email templates (written by Claude Code) ─────────────────────────────────
// 3 variations rotated across prospects so inboxes don't see identical messages.

function draft(prospect, index) {
  const name = prospect.businessName;
  const greeting = prospect.contactName ? `Hi ${prospect.contactName},` : 'Hi,';
  const variation = index % 3;

  if (variation === 0) {
    return {
      subject: `Partnership opportunity for ${name} — repair referrals`,
      body: `${greeting}

I wanted to reach out about a referral arrangement that might be useful for ${name}.

Most dealers in Mumbai sell and rent oxygen concentrators, but repairs are a different story. When a customer's machine breaks down and the dealer can't help, that customer is lost.

We're Zimedcare — a home healthcare company in Mumbai. We repair oxygen concentrators, CPAPs, and nebulizers in-house with certified technicians, usually within 2–3 days.

What we're proposing: whenever your customers ask about repairs, refer them to us. We complete the job, and you earn on every referral. No fees or commitments on your side.

If this sounds like a fit, just reply here or call us and we can sort out the details quickly.

Warm regards,
Ibrahim / Zimedcare
+91 7977336546`,
    };
  }

  if (variation === 1) {
    return {
      subject: `Quick question for ${name} — do you handle equipment repairs?`,
      body: `${greeting}

Do customers ever ask ${name} about repairing their oxygen concentrators or other home medical equipment?

Most dealers we speak to in Mumbai don't do repairs in-house — and their customers genuinely don't know where to go. We built Zimedcare specifically to fill that gap. We service oxygen concentrators, CPAP/BiPAP machines, and nebulizers using certified technicians at our Mumbai facility.

Here's the arrangement we're offering: you refer your repair customers to us, we handle everything, and you receive a share of every completed job. Simple, no paperwork, no cost to you.

If this sounds like something worth exploring, reply to this email or give us a call. Happy to keep it brief.

Regards,
Ibrahim / Zimedcare
+91 7977336546`,
    };
  }

  // variation === 2
  return {
    subject: `Repair referral partnership — ${name}`,
    body: `${greeting}

I'm reaching out because we're partnering with medical equipment dealers across Mumbai, and ${name} came up in our search.

We're Zimedcare. We specialise in repairing home medical equipment — oxygen concentrators, CPAP/BiPAP, nebulizers — with our own in-house technicians. Quick turnaround, honest pricing.

The pitch is straightforward: most dealers in the city don't do repairs, so customers with broken machines hit a dead end. We want to be the place those customers go — and we want to get there through dealer referrals. Every completed repair earns you a referral commission. No sign-up, no obligation.

Interested in a quick chat? Reply here or call us at your convenience.

Best,
Ibrahim / Zimedcare
+91 7977336546`,
  };
}

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
const OWN_DOMAINS = new Set(['zimedcare.com', 'zimedcare.in']);

/** Extract first valid single email from a possibly semicolon-separated string. */
function firstEmail(raw) {
  if (!raw) return null;
  for (const part of raw.split(/[;,]/)) {
    const m = part.trim().match(EMAIL_RE);
    if (!m) continue;
    const email = m[0].toLowerCase();
    const domain = email.split('@')[1];
    if (OWN_DOMAINS.has(domain)) continue;
    return email;
  }
  return null;
}

// ── Send via Hostinger Email API ──────────────────────────────────────────────
async function sendEmail(to, subject, body) {
  const token     = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const fromName  = process.env.OUTREACH_FROM_NAME  || 'Ibrahim | Zimedcare';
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

// ── Main ──────────────────────────────────────────────────────────────────────
try {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(` Mumbai Dealer Outreach — ${DRY_RUN ? 'DRY RUN (draft only)' : 'Draft + Send'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Get prospects: contact_found, have email, no outreach draft yet
  const prospects = await prisma.dealerProspect.findMany({
    where: {
      campaignId:   MUMBAI_CAMPAIGN_ID,
      status:       'contact_found',
      contactEmail: { not: null },
    },
    include: { emails: { where: { type: 'outreach' } } },
    orderBy: { createdAt: 'asc' },
  });

  const toDraft = prospects.filter(p => p.emails.length === 0).slice(0, SEND_LIMIT);
  console.log(`Prospects eligible  : ${prospects.filter(p => p.emails.length === 0).length}`);
  console.log(`Drafting for        : ${toDraft.length}\n`);

  // ── Phase 1: Draft ────────────────────────────────────────────────────────
  console.log('── Phase 1: Drafting emails ──');
  let drafted = 0;
  for (let i = 0; i < toDraft.length; i++) {
    const p = toDraft[i];
    const { subject, body } = draft(p, i);
    await prisma.dealerEmail.create({
      data: { prospectId: p.id, subject, body, type: 'outreach' },
    });
    drafted++;
    process.stdout.write(`\r  Drafted ${drafted}/${toDraft.length}`);
  }
  console.log(`\n  ✅ ${drafted} drafts saved\n`);

  if (DRY_RUN) {
    console.log('Dry run — skipping send. Remove --dry-run to send.');
    process.exit(0);
  }

  // ── Phase 2: Send ─────────────────────────────────────────────────────────
  console.log('── Phase 2: Sending emails ──');

  // Re-fetch with drafts now attached
  const readyProspects = await prisma.dealerProspect.findMany({
    where: {
      campaignId:   MUMBAI_CAMPAIGN_ID,
      status:       'contact_found',
      contactEmail: { not: null },
    },
    include: { emails: { where: { type: 'outreach', sentAt: null } } },
    orderBy: { createdAt: 'asc' },
  });

  const toSend = readyProspects.filter(p => p.emails.length > 0).slice(0, SEND_LIMIT);
  let sent = 0;
  let failed = 0;

  for (const p of toSend) {
    const email = p.emails[0];
    const toEmail = firstEmail(p.contactEmail);
    if (!toEmail) {
      console.log(`  ⚠️  ${p.businessName}: no valid email, skipping`);
      continue;
    }
    try {
      const resendId = await sendEmail(toEmail, email.subject, email.body);
      await prisma.dealerEmail.update({
        where: { id: email.id },
        data:  { sentAt: new Date(), resendId },
      });
      await prisma.dealerProspect.update({
        where: { id: p.id },
        data:  { status: 'emailed' },
      });
      sent++;
      console.log(`  ✅ ${p.businessName} <${toEmail}>`);
    } catch (err) {
      failed++;
      console.log(`  ❌ ${p.businessName}: ${err.message}`);
    }
    // Hostinger rate limit — wait 5s between sends
    await new Promise(r => setTimeout(r, 5000));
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
