import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';
import { siteUrl } from '@/lib/email';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DAILY_SEND_LIMIT = 10;

// Mon=1 Tue=2 Wed=3 Thu=4 — skip Fri/Sat/Sun for better deliverability
const SEND_DAYS = [1, 2, 3, 4];

// Re-search a campaign when active pipeline drops below this
const SEARCH_THRESHOLD = 5;

const GOAL_CONTEXT: Record<string, string> = {
  guest_post:    'The goal is to pitch a guest post contribution to this website.',
  link_insert:   'The goal is to suggest adding a link to our website on a relevant page of theirs.',
  resource_page: 'The goal is to get our website listed on their resources or tools page.',
  broken_link:   'The goal is to suggest replacing a broken link on their site with our URL.',
};

function outreachFrom(): string {
  const name = process.env.OUTREACH_FROM_NAME || 'Zimedcare';
  const email = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  return `${name} <${email}>`;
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
- Sign off as: Atiur / Zimedcare — no placeholders
- One clear, easy call to action at the end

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
}): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return 'dev-skip';

  const trackingPixel = `<img src="${siteUrl()}/api/bl/track/${params.emailId}.png" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`;
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${params.body}</pre>${trackingPixel}`;

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: outreachFrom(), to: params.to, subject: params.subject, html, text: params.body }),
  });

  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

async function run(base: string): Promise<{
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
            where: { status: { in: ['discovered', 'email_found', 'emailed', 'followed_up'] } },
          },
        },
      },
    },
  });

  let searched = 0;
  for (const campaign of activeCampaigns) {
    if (campaign._count.prospects < SEARCH_THRESHOLD) {
      try {
        await fetch(`${base}/api/bl/campaigns/${campaign.id}/search`, {
          method: 'POST',
          headers: cronHeaders,
        });
        searched++;
        console.log(`[bl-send] Searched for new prospects: ${campaign.name}`);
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
      await fetch(`${base}/api/bl/campaigns/${campaign.id}/scrape`, {
        method: 'POST',
        headers: cronHeaders,
      });
      scraped++;
      console.log(`[bl-send] Scraped emails: ${campaign.name}`);
    } catch (err) {
      console.error(`[bl-send] Scrape failed for ${campaign.name}:`, err);
    }
  }

  // ── Step 1: Draft — write emails for email_found prospects with no draft ─────
  const needDraft = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
    },
    include: {
      campaign: true,
      emails: { where: { type: 'outreach' } },
    },
  });

  const toDraft = needDraft.filter((p) => p.emails.length === 0);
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

  // ── Step 2: Send — only on Mon–Thu, up to 10/day ─────────────────────────────
  const dayOfWeek = new Date().getDay();
  if (!SEND_DAYS.includes(dayOfWeek)) {
    return { searched, scraped, drafted, sent: 0, failed: 0 };
  }

  const readyProspects = await prisma.bLProspect.findMany({
    where: {
      status: 'email_found',
      contactEmail: { not: null },
      campaign: { status: 'active' },
    },
    include: {
      emails: { where: { type: 'outreach', sentAt: null } },
    },
    take: DAILY_SEND_LIMIT * 2,
  });

  const toSend = readyProspects
    .filter((p) => p.emails.length > 0)
    .slice(0, DAILY_SEND_LIMIT);

  let sent = 0;
  let failed = 0;

  for (const prospect of toSend) {
    const email = prospect.emails[0];
    try {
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
  return handle(() => run(new URL(req.url).origin));
}

export async function POST(req: Request) {
  return handle(() => run(new URL(req.url).origin));
}
