import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { siteUrl } from '@/lib/email';
import { getBLSettings } from '@/app/api/bl/settings/route';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// ── Eligibility — layers 1–3 (same rules as cron, no AI call) ─────────────────

const BAD_EMAIL_PREFIXES = [
  'advertise', 'advertising', 'sales', 'help', 'support', 'customersupport',
  'customer-support', 'noreply', 'no-reply', 'webmaster', 'admin', 'marketing',
  'billing', 'accounts', 'legal', 'privacy', 'abuse', 'postmaster', 'newsletter', 'cs',
];

const BLOCKED_DOMAINS = [
  'pmc.ncbi.nlm.nih.gov', 'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov',
  'researchgate.net', 'academia.edu', 'semanticscholar.org',
  'sciencedirect.com', 'springer.com', 'nature.com', 'wiley.com',
  'researchandmarkets.com', 'statista.com', 'mordorintelligence.com',
  'grandviewresearch.com', 'marketsandmarkets.com',
  'wikipedia.org', 'facebook.com', 'twitter.com', 'linkedin.com',
  'instagram.com', 'youtube.com', 'amazon.com', 'flipkart.com',
  'espncricinfo.com', 'africa.espn.com', 'espn.com', 'journals.plos.org',
];

const BAD_DRAFT_PATTERNS = [
  /\[[\w\s]+\]/,
  /our keyword/i,
  /featuring.*keyword/i,
  /\bkeyword\b.*\bIndia\b/i,
  /\[Your Name\]/i,
  /\[Name\]/i,
  /\[Company\]/i,
];

function checkEligibility(email: string, domain: string, body: string): { eligible: boolean; reason: string } {
  // Layer 1: email prefix
  const prefix = email.split('@')[0].toLowerCase().replace(/[._-]/g, '');
  const badPrefix = BAD_EMAIL_PREFIXES.find((b) => prefix === b || prefix.startsWith(b));
  if (badPrefix) return { eligible: false, reason: `Email prefix "${email.split('@')[0]}" is not editorial (${badPrefix})` };

  // Layer 2: domain blocklist
  const d = domain.toLowerCase();
  const blocked = BLOCKED_DOMAINS.find((b) => d === b || d.endsWith('.' + b));
  if (blocked) return { eligible: false, reason: `Domain "${domain}" does not accept guest posts` };

  // Layer 3: draft quality
  for (const pattern of BAD_DRAFT_PATTERNS) {
    if (pattern.test(body)) return { eligible: false, reason: `Draft contains AI artifact: ${pattern.toString()}` };
  }

  return { eligible: true, reason: '' };
}

// ── Hostinger Mail API sender (with tracking pixel) ───────────────────────────

async function sendEmail(params: { to: string; subject: string; body: string; emailId: string }): Promise<string> {
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const fromName = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';

  if (!token || !mailboxId) throw new Error('Hostinger credentials not configured');

  const trackingPixel = `<img src="${siteUrl()}/api/bl/track/${params.emailId}.png" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`;
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${params.body}</pre>${trackingPixel}`;

  const res = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${mailboxId}/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: [params.to], displayName: fromName, subject: params.subject, text: params.body, html }),
  });

  if (res.status === 204) return 'sent';
  if (!res.ok) throw new Error(`Hostinger API ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  const data = await res.json().catch(() => ({})) as Record<string, unknown>;
  return String(data.messageId ?? data.id ?? 'sent');
}

// ── Route ─────────────────────────────────────────────────────────────────────

const SEND_DELAY_MS = 2000; // 2 s between individual sends — prevents Hostinger rate-limiting
const BATCH_SIZE    = 5;    // Max emails per manual "Send" click — prevents accidental blasts

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const { dailySendLimit, sendDays } = await getBLSettings();

    // Respect send days
    const dayOfWeek = new Date().getDay();
    if (!sendDays.includes(dayOfWeek)) {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return { sent: 0, failed: 0, skipped: 0, message: `Today (${dayNames[dayOfWeek]}) is not a configured send day.` };
    }

    // Count emails sent today (IST midnight)
    const IST_OFFSET_MS = 330 * 60 * 1000;
    const nowUtc = Date.now();
    const istMidnightUtc = new Date(
      Math.floor((nowUtc + IST_OFFSET_MS) / 86400000) * 86400000 - IST_OFFSET_MS,
    );
    const sentToday = await prisma.bLEmail.count({
      where: { type: 'outreach', sentAt: { gte: istMidnightUtc } },
    });
    const remainingQuota = Math.max(0, dailySendLimit - sentToday);

    if (remainingQuota === 0) {
      return { sent: 0, failed: 0, skipped: 0, message: `Daily limit reached (${sentToday}/${dailySendLimit} sent today).` };
    }

    // Find unsent drafts for this campaign only — cap at BATCH_SIZE per click
    const cap = Math.min(remainingQuota, BATCH_SIZE);
    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'email_found', contactEmail: { not: null } },
      include: { emails: { where: { type: 'outreach', sentAt: null } } },
      take: cap * 2,
    });

    const toSend = prospects.filter((p) => p.emails.length > 0).slice(0, cap);

    // Count how many unsent drafts remain after this batch (for the UI's "X more" indicator)
    const totalUnsent = await prisma.bLProspect.count({
      where: {
        campaignId: id,
        status: 'email_found',
        contactEmail: { not: null },
        emails: { some: { type: 'outreach', sentAt: null } },
      },
    });

    if (!toSend.length) {
      return { sent: 0, failed: 0, skipped: 0, remaining: 0, message: 'No unsent drafts found. Run Draft Emails (AI) first.' };
    }

    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (let i = 0; i < toSend.length; i++) {
      const prospect = toSend[i];
      const email = prospect.emails[0];

      // Eligibility check (layers 1–3)
      const check = checkEligibility(prospect.contactEmail!, prospect.domain, email.body);
      if (!check.eligible) {
        await prisma.bLEmail.create({
          data: { prospectId: prospect.id, subject: 'Eligibility check failed', body: check.reason, type: 'check_failed' },
        });
        await prisma.bLProspect.update({ where: { id: prospect.id }, data: { status: 'rejected' } });
        skipped++;
        continue;
      }

      try {
        const msgId = await sendEmail({
          to: prospect.contactEmail!,
          subject: email.subject,
          body: email.body,
          emailId: email.id,
        });

        await prisma.bLEmail.update({ where: { id: email.id }, data: { sentAt: new Date(), resendId: msgId } });
        await prisma.bLProspect.update({ where: { id: prospect.id }, data: { status: 'emailed' } });
        sent++;

        // Pace sends — skip delay after the last one
        if (i < toSend.length - 1) {
          await new Promise((r) => setTimeout(r, SEND_DELAY_MS));
        }
      } catch (err) {
        console.error(`[bl/send] Failed for ${prospect.domain}:`, err);
        failed++;
      }
    }

    const remaining = Math.max(0, totalUnsent - sent - skipped);

    return {
      sent,
      failed,
      skipped,
      remaining,
      total: toSend.length,
      dailyQuota: `${sentToday + sent}/${dailySendLimit}`,
    };
  });
}
