import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const DAILY_SEND_LIMIT = 20;

async function sendEmail(to: string, subject: string, body: string): Promise<string | null> {
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  if (!token || !mailboxId) return 'dev-skip';
  const fromName = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${body}</pre>`;
  const res = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${mailboxId}/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: [to], displayName: fromName, subject, text: body, html }),
  });
  if (res.status === 204) return 'sent';
  if (!res.ok) throw new Error(`Hostinger API ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json().catch(() => ({})) as { id?: string; messageId?: string };
  return String(data.messageId ?? data.id ?? 'sent');
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const ready = await prisma.dealerProspect.findMany({
      where: {
        campaignId: id,
        status: 'contact_found',
        contactEmail: { not: null },
      },
      include: { emails: { where: { type: 'outreach', sentAt: null } } },
      take: DAILY_SEND_LIMIT * 2,
    });

    const toSend = ready.filter((p) => p.emails.length > 0).slice(0, DAILY_SEND_LIMIT);

    let sent = 0;
    let failed = 0;

    for (const prospect of toSend) {
      const email = prospect.emails[0];
      try {
        const resendId = await sendEmail(prospect.contactEmail!, email.subject, email.body);
        await prisma.dealerEmail.update({
          where: { id: email.id },
          data: { sentAt: new Date(), resendId },
        });
        await prisma.dealerProspect.update({
          where: { id: prospect.id },
          data: { status: 'emailed' },
        });
        sent++;
        console.log(`[dealer-send] Sent to ${prospect.businessName} (${prospect.contactEmail})`);
      } catch (err) {
        console.error(`[dealer-send] Failed for ${prospect.businessName}:`, err);
        failed++;
      }
    }

    return { sent, failed };
  });
}
