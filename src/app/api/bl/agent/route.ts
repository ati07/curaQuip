import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface Check {
  id: string;
  label: string;
  status: 'ok' | 'warn' | 'error';
  detail: string;
}

interface PipelineMetrics {
  campaigns: { active: number; paused: number; total: number };
  prospects: Record<string, number>;
  stuckNoDraft: number;        // email_found, no outreach email, older than 24h
  stuckNotSent: number;        // email_found, has draft, not sent, older than 48h
  overdueFollowup: number;     // emailed 4+ days ago, no followup_1
  emailsLast7Days: number;
  opensLast7Days: number;
  repliesLast7Days: number;
  articlesSentLast7Days: number;
  linksEarned: number;
  lastEmailSentAt: string | null;
  lastFollowupAt: string | null;
  lastReplyAt: string | null;
  weeklyBlogLastAt: string | null;
  weeklyBlogThisWeek: boolean;
}

async function collectMetrics(): Promise<PipelineMetrics> {
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const [
    campaigns,
    prospectsByStatus,
    stuckNoDraftRows,
    stuckNotSentRows,
    overdueRows,
    recentEmails,
    weeklyBlogRows,
  ] = await Promise.all([
    prisma.bLCampaign.findMany({ select: { status: true } }),

    prisma.bLProspect.groupBy({ by: ['status'], _count: { id: true } }),

    // email_found with no outreach email, created 24h+ ago
    prisma.bLProspect.findMany({
      where: {
        status: 'email_found',
        contactEmail: { not: null },
        createdAt: { lte: ago(1) },
        campaign: { status: 'active' },
      },
      include: { emails: { where: { type: 'outreach' } } },
    }),

    // email_found with unsent draft, older than 48h
    prisma.bLProspect.findMany({
      where: {
        status: 'email_found',
        contactEmail: { not: null },
        createdAt: { lte: ago(2) },
        campaign: { status: 'active' },
      },
      include: { emails: { where: { type: 'outreach', sentAt: null } } },
    }),

    // emailed 4+ days ago with no followup_1
    prisma.bLProspect.findMany({
      where: { status: 'emailed' },
      include: { emails: { orderBy: { createdAt: 'asc' } } },
    }),

    // all emails in last 7 days
    prisma.bLEmail.findMany({
      where: { createdAt: { gte: ago(7) } },
      select: { type: true, sentAt: true, openedAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),

    // weekly blog posts
    prisma.blogPost.findMany({
      where: { isMockData: false },
      select: { publishedAt: true },
      orderBy: { publishedAt: 'desc' },
      take: 5,
    }),
  ]);

  const stuckNoDraft = stuckNoDraftRows.filter((p) => p.emails.length === 0).length;
  const stuckNotSent = stuckNotSentRows.filter((p) => p.emails.length > 0).length;

  const overdue4Days = overdueRows.filter((p) => {
    const outreach = p.emails.find((e) => e.type === 'outreach');
    const hasF1 = p.emails.some((e) => e.type === 'followup_1');
    return outreach?.sentAt && outreach.sentAt <= ago(4) && !hasF1;
  }).length;

  const statusMap: Record<string, number> = {};
  for (const row of prospectsByStatus) {
    statusMap[row.status] = row._count.id;
  }

  const sentEmails = recentEmails.filter((e) => e.sentAt);
  const opens = recentEmails.filter((e) => e.openedAt);
  const replies = recentEmails.filter((e) => e.type === 'reply');
  const articles = recentEmails.filter((e) => e.type === 'article_sent');

  const lastSent = sentEmails.find((e) => ['outreach', 'followup_1', 'followup_2'].includes(e.type));
  const lastFollowup = sentEmails.find((e) => ['followup_1', 'followup_2'].includes(e.type));
  const lastReply = replies[0];

  // Check if weekly blog was generated this week (Mon–Sun window)
  const thisMonday = new Date(now);
  thisMonday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  thisMonday.setHours(0, 0, 0, 0);
  const weeklyBlogThisWeek = weeklyBlogRows.some((b) => b.publishedAt >= thisMonday);

  return {
    campaigns: {
      active: campaigns.filter((c) => c.status === 'active').length,
      paused: campaigns.filter((c) => c.status === 'paused').length,
      total: campaigns.length,
    },
    prospects: statusMap,
    stuckNoDraft,
    stuckNotSent,
    overdueFollowup: overdue4Days,
    emailsLast7Days: sentEmails.filter((e) => e.type === 'outreach').length,
    opensLast7Days: opens.length,
    repliesLast7Days: replies.length,
    articlesSentLast7Days: articles.length,
    linksEarned: statusMap['linked'] ?? 0,
    lastEmailSentAt: lastSent?.sentAt?.toISOString() ?? null,
    lastFollowupAt: lastFollowup?.sentAt?.toISOString() ?? null,
    lastReplyAt: lastReply?.createdAt?.toISOString() ?? null,
    weeklyBlogLastAt: weeklyBlogRows[0]?.publishedAt?.toISOString() ?? null,
    weeklyBlogThisWeek,
  };
}

function buildChecks(m: PipelineMetrics): Check[] {
  const checks: Check[] = [];

  checks.push({
    id: 'campaigns',
    label: 'Active campaigns',
    status: m.campaigns.active > 0 ? 'ok' : m.campaigns.total > 0 ? 'warn' : 'error',
    detail: m.campaigns.active > 0
      ? `${m.campaigns.active} active, ${m.campaigns.paused} paused`
      : m.campaigns.total > 0
        ? 'All campaigns are paused — no emails will be sent'
        : 'No campaigns created yet',
  });

  checks.push({
    id: 'draft',
    label: 'Draft generation',
    status: m.stuckNoDraft === 0 ? 'ok' : m.stuckNoDraft <= 3 ? 'warn' : 'error',
    detail: m.stuckNoDraft === 0
      ? 'All email_found prospects have drafts'
      : `${m.stuckNoDraft} prospect${m.stuckNoDraft > 1 ? 's' : ''} waiting 24h+ for a draft — cron may be delayed`,
  });

  checks.push({
    id: 'send',
    label: 'Email sending',
    status: m.stuckNotSent === 0 ? 'ok' : m.stuckNotSent <= 5 ? 'warn' : 'error',
    detail: m.stuckNotSent === 0
      ? `${m.emailsLast7Days} outreach emails sent in the last 7 days`
      : `${m.stuckNotSent} draft${m.stuckNotSent > 1 ? 's' : ''} sitting unsent for 48h+ — check if today is a send day (Mon–Thu)`,
  });

  checks.push({
    id: 'followup',
    label: 'Follow-ups',
    status: m.overdueFollowup === 0 ? 'ok' : m.overdueFollowup <= 3 ? 'warn' : 'error',
    detail: m.overdueFollowup === 0
      ? m.lastFollowupAt
        ? `Last follow-up: ${new Date(m.lastFollowupAt).toLocaleDateString('en-IN')}`
        : 'No follow-ups needed yet'
      : `${m.overdueFollowup} prospect${m.overdueFollowup > 1 ? 's' : ''} overdue for Day 3 follow-up`,
  });

  checks.push({
    id: 'replies',
    label: 'Reply detection',
    status: 'ok',
    detail: m.repliesLast7Days > 0
      ? `${m.repliesLast7Days} repl${m.repliesLast7Days > 1 ? 'ies' : 'y'} received this week — webhook active`
      : 'No replies yet — webhook will fire when a reply arrives',
  });

  checks.push({
    id: 'articles',
    label: 'Article agent',
    status: 'ok',
    detail: m.articlesSentLast7Days > 0
      ? `${m.articlesSentLast7Days} article${m.articlesSentLast7Days > 1 ? 's' : ''} auto-sent this week`
      : 'No positive replies yet — agent ready and waiting',
  });

  checks.push({
    id: 'links',
    label: 'Links earned',
    status: m.linksEarned > 0 ? 'ok' : 'warn',
    detail: m.linksEarned > 0
      ? `${m.linksEarned} backlink${m.linksEarned > 1 ? 's' : ''} earned so far`
      : 'No links confirmed yet — keep the outreach going',
  });

  checks.push({
    id: 'weekly_blog',
    label: 'Weekly blog',
    status: m.weeklyBlogThisWeek ? 'ok' : new Date().getDay() >= 2 ? 'warn' : 'ok',
    detail: m.weeklyBlogThisWeek
      ? 'Blog post generated this week'
      : m.weeklyBlogLastAt
        ? `Last post: ${new Date(m.weeklyBlogLastAt).toLocaleDateString('en-IN')} — next one due Monday`
        : 'No blog posts generated yet — cron runs every Monday',
  });

  return checks;
}

async function generateAISummary(m: PipelineMetrics, checks: Check[]): Promise<string> {
  const issues = checks.filter((c) => c.status !== 'ok');
  const statusLines = checks.map((c) => `- ${c.label}: [${c.status.toUpperCase()}] ${c.detail}`).join('\n');

  const prompt = `You are a backlink outreach pipeline monitor for Zimedcare.

Here is the current pipeline status:

CAMPAIGN OVERVIEW:
- Active campaigns: ${m.campaigns.active}, Paused: ${m.campaigns.paused}
- Prospects by stage: ${Object.entries(m.prospects).map(([k, v]) => `${k}=${v}`).join(', ')}
- Links earned total: ${m.linksEarned}

LAST 7 DAYS:
- Outreach emails sent: ${m.emailsLast7Days}
- Opens: ${m.opensLast7Days}
- Replies received: ${m.repliesLast7Days}
- Articles sent: ${m.articlesSentLast7Days}

CHECKS:
${statusLines}

Write a short, plain-English health report (3–5 sentences).
- If everything looks fine, say so clearly and mention the strongest metric.
- If there are issues, name them directly and say what to do.
- End with one sentence about the most important next step.
- Keep it conversational, not corporate. No bullet points.`;

  try {
    const raw = await generateText(prompt, 'gemini');
    return raw.trim();
  } catch {
    return issues.length === 0
      ? 'Everything looks healthy. The pipeline is running smoothly.'
      : `Found ${issues.length} issue${issues.length > 1 ? 's' : ''}: ${issues.map((c) => c.label).join(', ')}.`;
  }
}

const ADMIN_EMAIL = 'atiurrahman.ansari@gmail.com';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

async function sendAlertEmail(summary: string, checks: Check[], metrics: PipelineMetrics): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const issues = checks.filter((c) => c.status !== 'ok');
  const hasErrors = checks.some((c) => c.status === 'error');

  const subject = hasErrors
    ? `❌ Backlink Pipeline — ${issues.length} issue${issues.length > 1 ? 's' : ''} need attention`
    : `⚠️ Backlink Pipeline — ${issues.length} warning${issues.length > 1 ? 's' : ''}`;

  const statusIcon = (s: 'ok' | 'warn' | 'error') =>
    s === 'ok' ? '✅' : s === 'warn' ? '⚠️' : '❌';

  const checkRows = checks
    .map((c) => `${statusIcon(c.status)} ${c.label}: ${c.detail}`)
    .join('\n');

  const statsLine = `Sent (7d): ${metrics.emailsLast7Days} | Opens: ${metrics.opensLast7Days} | Replies: ${metrics.repliesLast7Days} | Links earned: ${metrics.linksEarned}`;

  const body = `${summary}

──────────────────────────────
PIPELINE CHECKS
──────────────────────────────
${checkRows}

──────────────────────────────
STATS
──────────────────────────────
${statsLine}

──────────────────────────────
View pipeline: https://www.zimedcare.com/admin/backlinks/agent`;

  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.8;white-space:pre-wrap;max-width:680px;">${body}</pre>`;

  const from = process.env.OUTREACH_FROM_EMAIL
    ? `Zimedcare Monitor <${process.env.OUTREACH_FROM_EMAIL}>`
    : 'Zimedcare Monitor <info@zimedcare.com>';

  await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: ADMIN_EMAIL, subject, html, text: body }),
  });
}

// ── AI Campaign Manager ───────────────────────────────────────────────────────
// Called by the daily cron. Decides whether new campaigns are needed and
// uses Gemini to pick keywords/goals — Zimedcare never hardcodes them here.

// Target: 30 emails/day × 4 days/week = 120/week. Need ~60 email_found in
// pipeline at all times (2-day buffer). Create campaigns when buffer runs low.
const CAMPAIGN_MIN_EMAIL_FOUND = 60; // create campaigns when email_found drops below this
const CAMPAIGN_MAX_TOTAL       = 15; // allow up to 15 campaigns to keep pipeline full

interface CampaignSuggestion {
  name: string;
  keyword: string;
  goal: string;
}

async function manageCampaigns(metrics: PipelineMetrics): Promise<{ created: number; names: string[] }> {
  // Only count email_found — these are the prospects actually ready to draft and send.
  // Discovered prospects haven't been scraped yet and ~60% will never yield an email.
  const emailFound = metrics.prospects['email_found'] ?? 0;
  const needsMore  = metrics.campaigns.total === 0 || (emailFound < CAMPAIGN_MIN_EMAIL_FOUND && metrics.campaigns.total < CAMPAIGN_MAX_TOTAL);

  if (!needsMore) return { created: 0, names: [] };

  const existing = await prisma.bLCampaign.findMany({ select: { keyword: true, goal: true } });
  const existingKeywords = existing.map((c) => c.keyword).join(', ') || 'none';
  const wantCount = metrics.campaigns.total === 0 ? 3 : 2;

  const prompt = `You are the campaign manager for Zimedcare — a home healthcare equipment company in Mumbai selling oxygen concentrators, CPAP/BiPAP, nebulizers, and rental medical equipment.

CURRENT STATE:
- Total campaigns: ${metrics.campaigns.total}
- email_found prospects ready to send: ${emailFound} (target: 60+)
- Existing keywords already in use: ${existingKeywords}

TASK: Create ${wantCount} new backlink outreach campaigns.

RULES:
- Target health, medical, wellness, and home-care websites that could link to Zimedcare
- Never duplicate an existing keyword
- Focus on Zimedcare's products: oxygen concentrators, CPAP, BiPAP, nebulizers, pulse oximeters, home nursing equipment, medical equipment rental Mumbai
- Choose specific keywords that would find real blogger/publisher websites (not broad single words)
- Vary the goal — prefer guest_post but include link_insert or resource_page for some

Respond with valid JSON only — no markdown, no explanation:
{"campaigns":[{"name":"...","keyword":"...","goal":"guest_post|link_insert|resource_page|broken_link"}]}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { created: 0, names: [] };

    const parsed = JSON.parse(match[0]) as { campaigns: CampaignSuggestion[] };
    const validGoals = new Set(['guest_post', 'link_insert', 'resource_page', 'broken_link']);
    const toCreate = (parsed.campaigns ?? []).filter(
      (c) => c.name?.trim() && c.keyword?.trim() && validGoals.has(c.goal),
    );

    if (!toCreate.length) return { created: 0, names: [] };

    await prisma.bLCampaign.createMany({
      data: toCreate.map((c) => ({ name: c.name.trim(), keyword: c.keyword.trim(), goal: c.goal })),
    });

    console.log(`[bl-agent] Created ${toCreate.length} campaigns:`, toCreate.map((c) => c.keyword).join(', '));
    return { created: toCreate.length, names: toCreate.map((c) => c.name) };
  } catch (err) {
    console.error('[bl-agent] Campaign creation failed:', err);
    return { created: 0, names: [] };
  }
}

// GET — manual trigger from admin dashboard (no email sent)
export async function GET() {
  return handle(async () => {
    const [metrics, recentLogs] = await Promise.all([
      collectMetrics(),
      prisma.cronLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: { id: true, task: true, status: true, message: true, createdAt: true },
      }),
    ]);
    const checks = buildChecks(metrics);
    const summary = await generateAISummary(metrics, checks);

    return {
      checkedAt: new Date().toISOString(),
      summary,
      checks,
      metrics,
      recentLogs,
    };
  });
}

// POST — called by daily cron
export async function POST() {
  return handle(() => runBlAgentCron());
}

export async function runBlAgentCron() {
  // 1. Let AI decide if new campaigns are needed — runs before metrics so the
  //    fresh campaigns are counted in this run's health check.
  const campaignResult = await manageCampaigns(await collectMetrics());

  // 2. Re-collect metrics so the health check reflects any newly created campaigns.
  const metrics = await collectMetrics();
  const checks  = buildChecks(metrics);
  const summary = await generateAISummary(metrics, checks);

  // 3. Alert email only when there are real issues.
  const hasIssues = checks.some((c) => c.status !== 'ok');
  let emailSent = false;
  if (hasIssues) {
    try {
      await sendAlertEmail(summary, checks, metrics);
      emailSent = true;
    } catch (err) {
      console.error('[bl-agent] Alert email failed:', err);
    }
  }

  return {
    checkedAt: new Date().toISOString(),
    summary,
    checks,
    metrics,
    campaignsCreated: campaignResult.created,
    campaignNames: campaignResult.names,
    emailSent,
  };
}
