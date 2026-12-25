import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';
import { siteUrl } from '@/lib/email';
import * as cheerio from 'cheerio';
import { getBLSettings } from '@/app/api/bl/settings/route';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const GOAL_CONTEXT: Record<string, string> = {
  guest_post:    'The goal is to pitch a guest post contribution to this website.',
  link_insert:   'The goal is to suggest adding a link to our website on a relevant page of theirs.',
  resource_page: 'The goal is to get our website listed on their resources or tools page.',
  broken_link:   'The goal is to suggest replacing a broken link on their site with our URL.',
};

// ── Eligibility checker ───────────────────────────────────────────────────────

// Layer 1: contact email prefixes that are never editorial
const BAD_EMAIL_PREFIXES = [
  'advertise', 'advertising', 'sales', 'help', 'support', 'customersupport',
  'customer-support', 'noreply', 'no-reply', 'webmaster', 'admin', 'marketing',
  'billing', 'accounts', 'legal', 'privacy', 'abuse', 'postmaster', 'newsletter',
  'cs',
];

// Layer 2: domains that structurally cannot accept guest posts
const BLOCKED_DOMAINS = [
  'pmc.ncbi.nlm.nih.gov', 'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov',
  'researchgate.net', 'academia.edu', 'semanticscholar.org',
  'sciencedirect.com', 'springer.com', 'nature.com', 'wiley.com',
  'researchandmarkets.com', 'statista.com', 'mordorintelligence.com',
  'grandviewresearch.com', 'marketsandmarkets.com',
  'wikipedia.org', 'facebook.com', 'twitter.com', 'linkedin.com',
  'instagram.com', 'youtube.com', 'amazon.com', 'flipkart.com',
  'espncricinfo.com', 'africa.espn.com', 'espn.com',
  'journals.plos.org',
];

// Layer 3: draft quality — patterns that indicate a bad draft
const BAD_DRAFT_PATTERNS = [
  /\[[\w\s]+\]/,              // any [bracket placeholder]
  /our keyword/i,             // literally "our keyword"
  /featuring.*keyword/i,      // "featuring our keyword"
  /\bkeyword\b.*\bIndia\b/i, // keyword phrase leaked verbatim
  /\[Your Name\]/i,
  /\[Name\]/i,
  /\[Company\]/i,
];

interface EligibilityResult {
  eligible: boolean;
  reason: string;
}

function checkLayer1Email(email: string): EligibilityResult {
  const prefix = email.split('@')[0].toLowerCase().replace(/[._-]/g, '');
  const matched = BAD_EMAIL_PREFIXES.find((b) => prefix === b || prefix.startsWith(b));
  if (matched) {
    return { eligible: false, reason: `Contact email prefix "${email.split('@')[0]}" is not editorial (${matched})` };
  }
  return { eligible: true, reason: '' };
}

function checkLayer2Domain(domain: string): EligibilityResult {
  const d = domain.toLowerCase();
  const blocked = BLOCKED_DOMAINS.find((b) => d === b || d.endsWith('.' + b));
  if (blocked) {
    return { eligible: false, reason: `Domain "${domain}" does not accept guest posts (database/repository/platform)` };
  }
  return { eligible: true, reason: '' };
}

function checkLayer3Draft(body: string): EligibilityResult {
  for (const pattern of BAD_DRAFT_PATTERNS) {
    if (pattern.test(body)) {
      return { eligible: false, reason: `Draft contains AI artifact: matched pattern ${pattern.toString()}` };
    }
  }
  return { eligible: true, reason: '' };
}

async function checkLayer4AI(params: {
  domain: string;
  title: string | null;
  contactEmail: string;
  subject: string;
  body: string;
  goal: string;
}): Promise<EligibilityResult> {
  const { domain, title, contactEmail, subject, body, goal } = params;

  const prompt = `You are a quality checker for outreach emails being sent on behalf of Zimedcare, a home healthcare equipment company in Mumbai.

PROSPECT:
- Domain: ${domain}
- Page title: ${title ?? '(unknown)'}
- Contact email: ${contactEmail}
- Outreach goal: ${goal}

EMAIL DRAFT:
Subject: ${subject}
Body:
${body.slice(0, 600)}

Answer both questions:
1. Is this website (${domain}) a realistic target for guest post or link outreach from a home healthcare company? A good target is a health blog, wellness site, medical news site, or niche publication that publishes guest content. A bad target is a database, government repository, major newspaper editorial team (unless sent to the right contact), market research data company, or platform that never accepts outside contributions.
2. Does the email read like a real person wrote it? Check: no bracket placeholders, no phrases like "our keyword" or "featuring keyword", no obviously AI-generated filler, sign-off is natural.

Reply with valid JSON only:
{"eligible": true/false, "reason": "<one sentence explaining your decision>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { eligible: true, reason: 'AI check skipped — no JSON returned' };
    const parsed = JSON.parse(match[0]) as { eligible: boolean; reason: string };
    return { eligible: Boolean(parsed.eligible), reason: parsed.reason ?? '' };
  } catch {
    return { eligible: true, reason: 'AI check skipped — error' };
  }
}

async function checkEligibility(params: {
  domain: string;
  title: string | null;
  contactEmail: string;
  subject: string;
  body: string;
  goal: string;
}): Promise<EligibilityResult> {
  // Layer 1: email prefix
  const l1 = checkLayer1Email(params.contactEmail);
  if (!l1.eligible) return l1;

  // Layer 2: domain blocklist
  const l2 = checkLayer2Domain(params.domain);
  if (!l2.eligible) return l2;

  // Layer 3: draft quality
  const l3 = checkLayer3Draft(params.body);
  if (!l3.eligible) return l3;

  // Layer 4: AI judgement
  return checkLayer4AI(params);
}

async function fetchSiteSnippet(url: string): Promise<string> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', Accept: 'text/html' },
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = await res.text();
    const $ = cheerio.load(html);
    $('script, style, noscript, header, footer, nav').remove();
    return ($('article, main').first().text() || $('body').text())
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);
  } catch {
    return '';
  }
}

function buildDraftPrompt(params: {
  domain: string;
  title: string | null;
  siteSnippet: string;
  goal: string;
  keyword: string;
  template: string | null;
}): string {
  const { domain, title, siteSnippet, goal, keyword, template } = params;
  const goalCtx = GOAL_CONTEXT[goal] ?? goal;

  return `Write a cold outreach email for Zimedcare — a home healthcare equipment company in Mumbai (oxygen concentrators, CPAP/BiPAP, nebulizers).

TARGET WEBSITE: ${domain}
Page title: ${title ?? '(unknown)'}
${siteSnippet ? `Content: "${siteSnippet.slice(0, 400)}"` : ''}

GOAL: ${goalCtx}
KEYWORD: ${keyword}
${template ? `\nTEMPLATE (use as reference, don't copy):\n${template}` : ''}

WRITING STYLE — this is critical:
- Write like a real person, not a marketing email
- Use short, plain sentences — the kind you would type quickly
- Do NOT use fancy words: no "leverage", "synergy", "innovative", "comprehensive", "seamlessly", "foster", "elevate", "cutting-edge", "proactive", "utilize"
- Do NOT start with "I hope this email finds you well" or similar filler
- Do NOT use em dashes (—) or semicolons
- Vary sentence length — mix short and medium
- It is okay to be slightly informal, like you are emailing a colleague
- 120 to 160 words max
- Reference something real from their site to show you actually looked
- Sign off as: Ibrahim / Zimedcare\n+91 7977336546 — no placeholders
- One clear, easy call to action at the end
- NEVER write the keyword phrase verbatim in the body — weave the topic in naturally
- NEVER use square brackets anywhere in the email
- NEVER say "our keyword", "target keyword", or "featuring [anything]"

Output ONLY valid JSON, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;
}

async function draftEmail(params: {
  domain: string;
  title: string | null;
  url: string;
  goal: string;
  keyword: string;
  template: string | null;
}): Promise<{ subject: string; body: string } | null> {
  const siteSnippet = await fetchSiteSnippet(params.url);
  const prompt = buildDraftPrompt({ ...params, siteSnippet });
  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
    if (!parsed.subject || !parsed.body) return null;
    parsed.body = parsed.body.replace(/&#10;/g, '\n').replace(/&#13;/g, '');
    return { subject: parsed.subject.trim(), body: parsed.body.trim() };
  } catch {
    return null;
  }
}

async function sendEmail(params: {
  to: string;
  subject: string;
  body: string;
  emailId: string;
}): Promise<string> {
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const fromName = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';

  if (!token || !mailboxId) {
    throw new Error('Hostinger credentials not configured — set HOSTINGER_SMTP_PASSWORD and HOSTINGER_MAILBOX_ID');
  }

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

export async function runBlSend(base: string, dailySendLimit: number, sendDays: number[], searchThreshold: number): Promise<{
  searched: number;
  scraped: number;
  drafted: number;
  sent: number;
  failed: number;
}> {
  const cronHeaders = {
    authorization: `Bearer ${process.env.CRON_SECRET}`,
    'Content-Type': 'application/json',
  };

  // ── Step 0a: Search — refill campaigns whose active pipeline is running low ──
  const activeCampaigns = await prisma.bLCampaign.findMany({
    where: { status: 'active' },
    include: {
      _count: {
        select: {
          prospects: {
            // Count actionable prospects only — discovered with no scrape attempt + all progressing stages.
            // Discovered prospects with siteContent='scrape:no_email' are dead ends and don't count.
            where: {
              OR: [
                { status: { in: ['email_found', 'emailed', 'followed_up'] } },
                { status: 'discovered', siteContent: null },
              ],
            },
          },
        },
      },
    },
  });

  let searched = 0;
  for (const campaign of activeCampaigns) {
    if (campaign._count.prospects < searchThreshold) {
      try {
        const res = await fetch(`${base}/api/bl/campaigns/${campaign.id}/search`, {
          method: 'POST',
          headers: cronHeaders,
        });
        const data = await res.json().catch(() => ({})) as { created?: number; message?: string };
        searched++;
        if (data.message) {
          console.warn(`[bl-send] Search note for ${campaign.name}: ${data.message}`);
        } else {
          console.log(`[bl-send] Searched for new prospects: ${campaign.name} (+${data.created ?? '?'})`);
        }
      } catch (err) {
        console.error(`[bl-send] Search failed for ${campaign.name}:`, err);
      }
    }
  }

  // ── Step 0b: Scrape — extract emails from any discovered prospects ──────────
  const campaignsWithDiscovered = await prisma.bLCampaign.findMany({
    where: {
      status: 'active',
      prospects: { some: { status: 'discovered' } },
    },
    select: { id: true, name: true },
  });

  let scraped = 0;
  for (const campaign of campaignsWithDiscovered) {
    try {
      const res = await fetch(`${base}/api/bl/campaigns/${campaign.id}/scrape`, {
        method: 'POST',
        headers: cronHeaders,
      });
      const data = await res.json().catch(() => ({})) as { scraped?: number; found?: number };
      scraped++;
      console.log(`[bl-send] Scraped emails: ${campaign.name} (scraped=${data.scraped ?? '?'}, found=${data.found ?? '?'})`);
    } catch (err) {
      console.error(`[bl-send] Scrape failed for ${campaign.name}:`, err);
    }
  }

  // ── Step 1: Draft — write emails for email_found prospects with no draft ─────
  // Use a DB-level existence check (not just the included array) to avoid race-condition
  // duplicates when two bl-send invocations overlap.
  const needDraft = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
      emails: { none: { type: 'outreach' } },
    },
    include: { campaign: true },
  });

  const toDraft = needDraft;
  let drafted = 0;

  for (const prospect of toDraft) {
    try {
      const email = await draftEmail({
        domain: prospect.domain,
        title: prospect.title,
        url: prospect.url,
        goal: prospect.campaign.goal,
        keyword: prospect.campaign.keyword,
        template: prospect.campaign.template,
      });
      if (!email) continue;
      await prisma.bLEmail.create({
        data: {
          prospectId: prospect.id,
          subject: email.subject,
          body: email.body,
          type: 'outreach',
        },
      });
      drafted++;
    } catch (err) {
      console.error(`[bl-send] Draft failed for ${prospect.domain}:`, err);
    }
  }

  // ── Step 2: Send — only on configured send days, up to dailySendLimit/day ──────
  const dayOfWeek = new Date().getDay();
  if (!sendDays.includes(dayOfWeek)) {
    return { searched, scraped, drafted, sent: 0, failed: 0 };
  }

  // Count emails already sent today so manual triggers + cron never exceed the daily quota.
  // Use IST midnight (UTC+5:30) — cron runs at 04:15 IST which is 22:45 UTC the previous day,
  // so UTC midnight would miss emails sent between IST midnight and 05:30 IST.
  const IST_OFFSET_MS = 330 * 60 * 1000; // 5h30m
  const nowUtc = Date.now();
  const istMidnightUtc = new Date(
    Math.floor((nowUtc + IST_OFFSET_MS) / 86400000) * 86400000 - IST_OFFSET_MS
  );
  const sentToday = await prisma.bLEmail.count({
    where: { type: 'outreach', sentAt: { gte: istMidnightUtc } },
  });
  const remainingQuota = Math.max(0, dailySendLimit - sentToday);
  if (remainingQuota === 0) {
    return { searched, scraped, drafted, sent: 0, failed: 0 };
  }

  const readyProspects = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
    },
    include: {
      campaign: { select: { goal: true } },
      emails: { where: { type: 'outreach', sentAt: null } },
    },
    take: remainingQuota * 2,
  });

  const toSend = readyProspects
    .filter((p) => p.emails.length > 0)
    .slice(0, remainingQuota);

  let sent = 0;
  let failed = 0;

  for (const prospect of toSend) {
    const email = prospect.emails[0];
    try {
      // ── Eligibility check before sending ────────────────────────────
      const check = await checkEligibility({
        domain: prospect.domain,
        title: prospect.title ?? null,
        contactEmail: prospect.contactEmail!,
        subject: email.subject,
        body: email.body,
        goal: prospect.campaign.goal,
      });

      if (!check.eligible) {
        console.warn(`[bl-send] REJECTED ${prospect.domain}: ${check.reason}`);
        // Save rejection reason as a system note visible in campaign view
        await prisma.bLEmail.create({
          data: {
            prospectId: prospect.id,
            subject: 'Eligibility check failed',
            body: check.reason,
            type: 'check_failed',
          },
        });
        await prisma.bLProspect.update({
          where: { id: prospect.id },
          data: { status: 'rejected' },
        });
        failed++;
        continue;
      }

      // ── Send ──────────────────────────────────────────────────────────
      const resendId = await sendEmail({
        to: prospect.contactEmail!,
        subject: email.subject,
        body: email.body,
        emailId: email.id,
      });
      await prisma.bLEmail.update({
        where: { id: email.id },
        data: { sentAt: new Date(), resendId },
      });
      await prisma.bLProspect.update({
        where: { id: prospect.id },
        data: { status: 'emailed' },
      });
      sent++;
      console.log(`[bl-send] Sent to ${prospect.domain} (${prospect.contactEmail})`);
    } catch (err) {
      console.error(`[bl-send] Send failed for ${prospect.domain}:`, err);
      failed++;
    }
  }

  return { searched, scraped, drafted, sent, failed };
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => {
    const { dailySendLimit, sendDays, searchThreshold } = await getBLSettings();
    return runBlSend(new URL(req.url).origin, dailySendLimit, sendDays, searchThreshold);
  });
}

export async function POST(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => {
    const { dailySendLimit, sendDays, searchThreshold } = await getBLSettings();
    return runBlSend(new URL(req.url).origin, dailySendLimit, sendDays, searchThreshold);
  });
}
