import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DAILY_SEND_LIMIT = 20;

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
