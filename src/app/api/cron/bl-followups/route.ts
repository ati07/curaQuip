import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { siteUrl } from '@/lib/email';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

async function sendFollowUp(params: {
  to: string;
  subject: string;
  body: string;
  emailId: string;
}): Promise<string | null> {
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  if (!token || !mailboxId) return 'dev-skip';
  const fromName = process.env.OUTREACH_FROM_NAME || 'Zimedcare';

  const trackingPixel = `<img src="${siteUrl()}/api/bl/track/${params.emailId}.png" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`;
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${params.body}</pre>${trackingPixel}`;

  const res = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${mailboxId}/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: [params.to], displayName: fromName, subject: params.subject, text: params.body, html }),
  });

  if (res.status === 204) return 'sent';
  if (!res.ok) throw new Error(`Hostinger API ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json().catch(() => ({})) as { id?: string; messageId?: string };
  return String(data.messageId ?? data.id ?? 'sent');
}

function followUpBody(originalSubject: string, type: 'followup_1' | 'followup_2'): { subject: string; body: string } {
  const subject = `Re: ${originalSubject}`;
  const body =
    type === 'followup_1'
      ? `Hi,\n\nJust following up on my email from a few days ago.\n\nI wanted to check if you had a chance to consider the guest post idea I shared. I know inboxes get busy, so no pressure at all — just wanted to make sure it didn't get lost.\n\nHappy to share a few topic ideas if that would help you decide.\n\nBest,\nIbrahim / Zimedcare\n+91 7977336546`
      : `Hi,\n\nThis will be my last follow-up — I don't want to clutter your inbox.\n\nIf the timing isn't right or this isn't a fit, completely understood. If you'd ever like to revisit a collaboration in the future, feel free to reach out.\n\nThanks for your time.\n\nBest,\nIbrahim / Zimedcare\n+91 7977336546`;
  return { subject, body };
}

export async function runFollowUps() {
  const now = new Date();
  const day3Cutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const day7Cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Prospects emailed 3+ days ago — need followup_1
  const needDay3 = await prisma.bLProspect.findMany({
    where: { status: 'emailed' },
    include: {
      emails: { orderBy: { createdAt: 'asc' } },
    },
  });

  let sent3 = 0;
  let sent7 = 0;

  for (const prospect of needDay3) {
    if (!prospect.contactEmail) continue;

    const outreach = prospect.emails.find((e) => e.type === 'outreach');
    if (!outreach?.sentAt) continue;

    const hasFollowup1 = prospect.emails.some((e) => e.type === 'followup_1');
    const hasFollowup2 = prospect.emails.some((e) => e.type === 'followup_2');

    // Day 7 follow-up: has followup_1 sent 7+ days ago, no followup_2
    if (hasFollowup1 && !hasFollowup2) {
      const fu1 = prospect.emails.find((e) => e.type === 'followup_1');
      if (fu1?.sentAt && fu1.sentAt <= day7Cutoff) {
        const { subject, body } = followUpBody(outreach.subject, 'followup_2');
        const newEmail = await prisma.bLEmail.create({
          data: { prospectId: prospect.id, subject, body, type: 'followup_2' },
        });
        try {
          const resendId = await sendFollowUp({ to: prospect.contactEmail, subject, body, emailId: newEmail.id });
          await prisma.bLEmail.update({ where: { id: newEmail.id }, data: { sentAt: new Date(), resendId } });
          sent7++;
        } catch (err) {
          console.error(`[bl-followups] Day 7 failed for ${prospect.domain}:`, err);
        }
      }
      continue;
    }

    // Day 3 follow-up: outreach sent 3+ days ago, no followup_1 yet
    if (!hasFollowup1 && outreach.sentAt <= day3Cutoff) {
      const { subject, body } = followUpBody(outreach.subject, 'followup_1');
      const newEmail = await prisma.bLEmail.create({
        data: { prospectId: prospect.id, subject, body, type: 'followup_1' },
      });
      try {
        const resendId = await sendFollowUp({ to: prospect.contactEmail, subject, body, emailId: newEmail.id });
        await prisma.bLEmail.update({ where: { id: newEmail.id }, data: { sentAt: new Date(), resendId } });
        await prisma.bLProspect.update({ where: { id: prospect.id }, data: { status: 'followed_up' } });
        sent3++;
      } catch (err) {
        console.error(`[bl-followups] Day 3 failed for ${prospect.domain}:`, err);
      }
    }
  }

  return { day3: sent3, day7: sent7 };
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runFollowUps());
}

export async function POST() {
  return handle(async () => runFollowUps());
}
