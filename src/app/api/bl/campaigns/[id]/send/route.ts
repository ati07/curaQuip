import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { siteUrl } from '@/lib/email';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function outreachFrom(): string {
  const name = process.env.OUTREACH_FROM_NAME || 'Zimedcare';
  const email = process.env.OUTREACH_FROM_EMAIL || process.env.EMAIL_FROM || 'info@zimedcare.com';
  return `${name} <${email}>`;
}

async function sendOutreachEmail(params: {
  to: string;
  subject: string;
  body: string;
  emailId: string;
}): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[bl/send] RESEND_API_KEY not set — skipping send to ${params.to}`);
    return 'dev-skip';
  }

  const trackingPixel = `<img src="${siteUrl()}/api/bl/track/${params.emailId}.png" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`;

  // Plain-text body for cold outreach deliverability; wrap in minimal HTML for pixel
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${params.body}</pre>${trackingPixel}`;

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: outreachFrom(),
      to: params.to,
      subject: params.subject,
      html,
      text: params.body,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Resend ${res.status}: ${detail}`);
  }

  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    // Find all unsent outreach drafts with a contact email
    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'email_found', contactEmail: { not: null } },
      include: {
        emails: { where: { type: 'outreach', sentAt: null } },
      },
    });

    const toSend = prospects.filter((p) => p.emails.length > 0);

    if (!toSend.length) {
      return { sent: 0, failed: 0, message: 'No unsent drafts found. Run Draft Emails (AI) first.' };
    }

    let sent = 0;
    let failed = 0;

    for (const prospect of toSend) {
      const email = prospect.emails[0];
      try {
        const resendId = await sendOutreachEmail({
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
      } catch (err) {
        console.error(`[bl/send] Failed for ${prospect.domain}:`, err);
        failed++;
      }
    }

    return { sent, failed, total: toSend.length };
  });
}
