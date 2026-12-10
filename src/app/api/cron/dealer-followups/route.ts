import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function outreachFrom(): string {
  const name = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';
  const email = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  return `${name} <${email}>`;
}

async function sendEmail(to: string, subject: string, body: string): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return 'dev-skip';
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${body}</pre>`;
  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: outreachFrom(), to, subject, html, text: body }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

function followUpBody(originalSubject: string, type: 'followup_1' | 'followup_2'): { subject: string; body: string } {
  const subject = `Re: ${originalSubject}`;
  const body =
    type === 'followup_1'
      ? `Hi,\n\nJust following up on my earlier email about a repair referral partnership.\n\nMost dealers we speak with find it useful — when a customer brings in a broken machine that you can't fix, instead of turning them away, you can refer them to us and earn something from every job. No investment, no paperwork on your side.\n\nIf you'd like to know more, just reply here or call me directly.\n\nBest,\nIbrahim / Zimedcare\n+91 7977336546`
      : `Hi,\n\nThis is my last follow-up — I don't want to keep pinging you.\n\nIf the timing isn't right or this isn't a fit, no problem at all. If you'd ever like to explore it in the future, feel free to get in touch.\n\nThanks for your time.\n\nBest,\nIbrahim / Zimedcare\n+91 7977336546`;
  return { subject, body };
}

export async function runDealerFollowUps() {
  const now = new Date();
  const day3Cutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const day7Cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const prospects = await prisma.dealerProspect.findMany({
    where: { status: { in: ['emailed', 'followed_up'] }, contactEmail: { not: null } },
    include: { emails: { orderBy: { createdAt: 'asc' } } },
  });

  let sent3 = 0;
  let sent7 = 0;

  for (const prospect of prospects) {
    if (!prospect.contactEmail) continue;

    const outreach = prospect.emails.find((e) => e.type === 'outreach');
    if (!outreach?.sentAt) continue;

    const hasFollowup1 = prospect.emails.some((e) => e.type === 'followup_1');
    const hasFollowup2 = prospect.emails.some((e) => e.type === 'followup_2');

    // Day 7: followup_1 sent 7+ days ago, no followup_2 yet
    if (hasFollowup1 && !hasFollowup2) {
      const fu1 = prospect.emails.find((e) => e.type === 'followup_1');
      if (fu1?.sentAt && fu1.sentAt <= day7Cutoff) {
        const { subject, body } = followUpBody(outreach.subject, 'followup_2');
        const newEmail = await prisma.dealerEmail.create({
          data: { prospectId: prospect.id, subject, body, type: 'followup_2' },
        });
        try {
          const resendId = await sendEmail(prospect.contactEmail, subject, body);
          await prisma.dealerEmail.update({ where: { id: newEmail.id }, data: { sentAt: new Date(), resendId } });
          await prisma.dealerProspect.update({ where: { id: prospect.id }, data: { status: 'unresponsive' } });
          sent7++;
        } catch (err) {
          console.error(`[dealer-followups] Day 7 failed for ${prospect.businessName}:`, err);
        }
      }
      continue;
    }

    // Day 3: outreach sent 3+ days ago, no followup_1 yet
    if (!hasFollowup1 && outreach.sentAt <= day3Cutoff) {
      const { subject, body } = followUpBody(outreach.subject, 'followup_1');
      const newEmail = await prisma.dealerEmail.create({
        data: { prospectId: prospect.id, subject, body, type: 'followup_1' },
      });
      try {
        const resendId = await sendEmail(prospect.contactEmail, subject, body);
        await prisma.dealerEmail.update({ where: { id: newEmail.id }, data: { sentAt: new Date(), resendId } });
        await prisma.dealerProspect.update({ where: { id: prospect.id }, data: { status: 'followed_up' } });
        sent3++;
      } catch (err) {
        console.error(`[dealer-followups] Day 3 failed for ${prospect.businessName}:`, err);
      }
    }
  }

  return { day3: sent3, day7: sent7 };
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runDealerFollowUps());
}

export async function POST() {
  return handle(async () => runDealerFollowUps());
}
