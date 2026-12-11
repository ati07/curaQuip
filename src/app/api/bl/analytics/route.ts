import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/api-helpers';
import { getBraveUsage } from '@/lib/brave-budget';

export const dynamic = 'force-dynamic';

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  return handle(async () => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [cronLogs, emails] = await Promise.all([
      prisma.cronLog.findMany({
        where: { task: 'bl-send', createdAt: { gte: thirtyDaysAgo } },
        select: { message: true, createdAt: true },
      }),
      prisma.bLEmail.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { type: true, sentAt: true, openedAt: true, createdAt: true },
      }),
    ]);

    // Aggregate cron logs by day
    const cronByDay: Record<string, { searches: number; braveCalls: number }> = {};
    for (const log of cronLogs) {
      const key = dateKey(new Date(log.createdAt));
      try {
        const msg = JSON.parse(log.message) as { searched?: number };
        const s = msg.searched ?? 0;
        if (!cronByDay[key]) cronByDay[key] = { searches: 0, braveCalls: 0 };
        cronByDay[key].searches += s;
        cronByDay[key].braveCalls += s * 10; // 5 qualifiers × 2 pages = 10 calls per campaign search
      } catch { /* skip unparseable */ }
    }

    // Aggregate emails by day
    const emailsByDay: Record<string, { sent: number; opens: number; replies: number }> = {};
    const ensure = (key: string) => {
      if (!emailsByDay[key]) emailsByDay[key] = { sent: 0, opens: 0, replies: 0 };
    };
    for (const email of emails) {
      if (email.sentAt && ['outreach', 'followup_1', 'followup_2'].includes(email.type)) {
        const key = dateKey(new Date(email.sentAt));
        ensure(key); emailsByDay[key].sent++;
      }
      if (email.openedAt) {
        const key = dateKey(new Date(email.openedAt));
        ensure(key); emailsByDay[key].opens++;
      }
      if (email.type === 'reply') {
        const key = dateKey(new Date(email.createdAt));
        ensure(key); emailsByDay[key].replies++;
      }
    }

    // Build 30-day array (newest first)
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      return {
        date: key,
        searches: cronByDay[key]?.searches ?? 0,
        braveCalls: cronByDay[key]?.braveCalls ?? 0,
        sent: emailsByDay[key]?.sent ?? 0,
        opens: emailsByDay[key]?.opens ?? 0,
        replies: emailsByDay[key]?.replies ?? 0,
      };
    });

    // This-month totals
    const monthPrefix = dateKey(now).slice(0, 7);
    const monthDays = days.filter((d) => d.date.startsWith(monthPrefix));
    const totals = {
      searches: monthDays.reduce((s, d) => s + d.searches, 0),
      braveCalls: monthDays.reduce((s, d) => s + d.braveCalls, 0),
      sent: monthDays.reduce((s, d) => s + d.sent, 0),
      opens: monthDays.reduce((s, d) => s + d.opens, 0),
      replies: monthDays.reduce((s, d) => s + d.replies, 0),
    };

    // Real Brave usage from DB tracker (accurate, resets each month)
    const { count: braveUsed, remaining: braveRemaining } = await getBraveUsage();

    return { days, totals: { ...totals, braveUsed, braveRemaining } };
  });
}
