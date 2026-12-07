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
  stuckNoDraft: number;
  stuckNotSent: number;
  overdueFollowup: number;
  emailsLast7Days: number;
  repliesLast7Days: number;
  partners: number;
  referralsTotal: number;
  referralsCompleted: number;
  lastEmailSentAt: string | null;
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
    partners,
    referrals,
  ] = await Promise.all([
    prisma.dealerCampaign.findMany({ select: { status: true } }),

    prisma.dealerProspect.groupBy({ by: ['status'], _count: { id: true } }),

    // contact_found with no outreach email, created 24h+ ago
    prisma.dealerProspect.findMany({
      where: {
        status: 'contact_found',
        contactEmail: { not: null },
        createdAt: { lte: ago(1) },
        campaign: { status: 'active' },
      },
      include: { emails: { where: { type: 'outreach' } } },
    }),

    // has unsent outreach draft, older than 48h
    prisma.dealerProspect.findMany({
      where: {
        status: 'contact_found',
        contactEmail: { not: null },
        createdAt: { lte: ago(2) },
        campaign: { status: 'active' },
      },
      include: { emails: { where: { type: 'outreach', sentAt: null } } },
    }),

    // emailed 4+ days ago with no followup_1
    prisma.dealerProspect.findMany({
      where: { status: 'emailed' },
      include: { emails: { orderBy: { createdAt: 'asc' } } },
    }),

    prisma.dealerEmail.findMany({
      where: { createdAt: { gte: ago(7) } },
      select: { type: true, sentAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),

    prisma.dealerProspect.count({ where: { isPartner: true } }),

    prisma.dealerReferral.findMany({ select: { status: true } }),
  ]);

  const stuckNoDraft = stuckNoDraftRows.filter((p) => p.emails.length === 0).length;
  const stuckNotSent = stuckNotSentRows.filter((p) => p.emails.length > 0).length;

  const overdue4Days = overdueRows.filter((p) => {
    const outreach = p.emails.find((e) => e.type === 'outreach');
    const hasF1 = p.emails.some((e) => e.type === 'followup_1');
    return outreach?.sentAt && outreach.sentAt <= new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000) && !hasF1;
  }).length;

  const statusMap: Record<string, number> = {};
  for (const row of prospectsByStatus) {
    statusMap[row.status] = row._count.id;
  }

  const sentEmails = recentEmails.filter((e) => e.sentAt);
  const lastSent = sentEmails[0];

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
    repliesLast7Days: statusMap['replied'] ?? 0,
    partners,
    referralsTotal: referrals.length,
    referralsCompleted: referrals.filter((r) => r.status === 'completed').length,
    lastEmailSentAt: lastSent?.sentAt?.toISOString() ?? null,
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
        ? 'All campaigns paused — no emails will be sent'
        : 'No dealer campaigns created yet',
  });

  checks.push({
    id: 'draft',
    label: 'Draft generation',
    status: m.stuckNoDraft === 0 ? 'ok' : m.stuckNoDraft <= 3 ? 'warn' : 'error',
    detail: m.stuckNoDraft === 0
      ? 'All contact_found prospects have drafts or are queued'
      : `${m.stuckNoDraft} prospect${m.stuckNoDraft > 1 ? 's' : ''} waiting 24h+ for a draft`,
  });

  checks.push({
    id: 'send',
    label: 'Email sending',
    status: m.stuckNotSent === 0 ? 'ok' : m.stuckNotSent <= 5 ? 'warn' : 'error',
    detail: m.stuckNotSent === 0
      ? `${m.emailsLast7Days} outreach emails sent in the last 7 days`
      : `${m.stuckNotSent} draft${m.stuckNotSent > 1 ? 's' : ''} sitting unsent for 48h+`,
  });

  checks.push({
    id: 'followup',
    label: 'Follow-ups',
    status: m.overdueFollowup === 0 ? 'ok' : m.overdueFollowup <= 3 ? 'warn' : 'error',
    detail: m.overdueFollowup === 0
      ? m.lastEmailSentAt
        ? `Last email sent: ${new Date(m.lastEmailSentAt).toLocaleDateString('en-IN')}`
        : 'No follow-ups needed yet'
      : `${m.overdueFollowup} dealer${m.overdueFollowup > 1 ? 's' : ''} overdue for Day 3 follow-up`,
  });

  checks.push({
    id: 'partners',
    label: 'Partner conversions',
    status: m.partners > 0 ? 'ok' : 'warn',
    detail: m.partners > 0
      ? `${m.partners} dealer${m.partners > 1 ? 's' : ''} converted to partner`
      : 'No partners yet — keep the outreach going',
  });

  checks.push({
    id: 'referrals',
    label: 'Referral pipeline',
    status: m.referralsTotal > 0 ? 'ok' : m.partners > 0 ? 'warn' : 'ok',
    detail: m.referralsTotal > 0
      ? `${m.referralsTotal} referrals logged, ${m.referralsCompleted} completed`
      : m.partners > 0
        ? `${m.partners} partner${m.partners > 1 ? 's' : ''} active but no referrals logged yet`
        : 'No referrals yet — will appear when dealers start sending customers',
  });

  return checks;
}

async function generateAISummary(m: PipelineMetrics, checks: Check[]): Promise<string> {
  const issues = checks.filter((c) => c.status !== 'ok');
  const statusLines = checks.map((c) => `- ${c.label}: [${c.status.toUpperCase()}] ${c.detail}`).join('\n');

  const prompt = `You are a dealer outreach pipeline monitor for Zimedcare — a home healthcare company in Mumbai pitching repair referral partnerships to local medical equipment dealers.

PIPELINE STATE:
- Active campaigns: ${m.campaigns.active}, Total: ${m.campaigns.total}
- Prospects: ${Object.entries(m.prospects).map(([k, v]) => `${k}=${v}`).join(', ')}
- Partners converted: ${m.partners}
- Referrals: ${m.referralsTotal} total, ${m.referralsCompleted} completed

LAST 7 DAYS:
- Outreach emails sent: ${m.emailsLast7Days}
- Replies: ${m.repliesLast7Days}

CHECKS:
${statusLines}

Write a short, plain health report (3–5 sentences).
- If healthy, say so and highlight the best metric.
- If issues exist, name them directly and say what to fix.
- End with the most important next step.
- Conversational, not corporate. No bullet points.`;

  try {
    const raw = await generateText(prompt, 'gemini');
    return raw.trim();
  } catch {
    return issues.length === 0
      ? 'Dealer pipeline looks healthy. Keep the outreach going.'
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
    ? `❌ Dealer Pipeline — ${issues.length} issue${issues.length > 1 ? 's' : ''} need attention`
    : `⚠️ Dealer Pipeline — ${issues.length} warning${issues.length > 1 ? 's' : ''}`;

  const statusIcon = (s: 'ok' | 'warn' | 'error') => s === 'ok' ? '✅' : s === 'warn' ? '⚠️' : '❌';
  const checkRows = checks.map((c) => `${statusIcon(c.status)} ${c.label}: ${c.detail}`).join('\n');
  const statsLine = `Sent (7d): ${metrics.emailsLast7Days} | Partners: ${metrics.partners} | Referrals: ${metrics.referralsTotal}`;

  const body = `${summary}\n\n──────────────────────────────\nCHECKS\n──────────────────────────────\n${checkRows}\n\n──────────────────────────────\nSTATS\n──────────────────────────────\n${statsLine}\n\n──────────────────────────────\nView pipeline: https://www.zimedcare.com/admin/dealers/agent`;
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.8;white-space:pre-wrap;max-width:680px;">${body}</pre>`;
  const from = process.env.OUTREACH_FROM_EMAIL ? `Zimedcare Monitor <${process.env.OUTREACH_FROM_EMAIL}>` : 'Zimedcare Monitor <info@zimedcare.com>';

  await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: ADMIN_EMAIL, subject, html, text: body }),
  });
}

// GET — manual trigger from admin dashboard
export async function GET() {
  return handle(async () => {
    const metrics = await collectMetrics();
    const checks = buildChecks(metrics);
    const summary = await generateAISummary(metrics, checks);
    return { checkedAt: new Date().toISOString(), summary, checks, metrics };
  });
}

// POST — called by daily cron
export async function POST() {
  return handle(async () => {
    const metrics = await collectMetrics();
    const checks = buildChecks(metrics);
    const summary = await generateAISummary(metrics, checks);

    const hasIssues = checks.some((c) => c.status !== 'ok');
    let emailSent = false;
    if (hasIssues) {
      try { await sendAlertEmail(summary, checks, metrics); emailSent = true; }
      catch (err) { console.error('[dealer-agent] Alert email failed:', err); }
    }

    return { checkedAt: new Date().toISOString(), summary, checks, metrics, emailSent };
  });
}
