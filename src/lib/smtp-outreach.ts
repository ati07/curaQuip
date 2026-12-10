/**
 * Hostinger Email API sender for outreach AI replies.
 *
 * Used by dealer and BL webhook handlers so replies don't consume
 * the Resend daily quota (which is reserved for cold outreach blasts).
 *
 * Required env vars:
 *   OUTREACH_FROM_EMAIL      e.g. info@zimedcare.com
 *   OUTREACH_FROM_NAME       e.g. Atiur | Zimedcare
 *   HOSTINGER_SMTP_PASSWORD  Hostinger Email API token (Bearer)
 *   HOSTINGER_MAILBOX_ID     Mailbox resource ID (e.g. AC1a2b3c4d5e6f7g)
 *                            Find it via: GET https://api.mail.hostinger.com/api/v1/mailboxes
 */
import 'server-only';

const API_BASE = 'https://api.mail.hostinger.com/api/v1/mailboxes';

export async function sendOutreachReply(
  to: string,
  subject: string,
  body: string,
): Promise<string> {
  const token      = process.env.HOSTINGER_SMTP_PASSWORD;
  const mailboxId  = process.env.HOSTINGER_MAILBOX_ID;
  const fromEmail  = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  const fromName   = process.env.OUTREACH_FROM_NAME  || 'Atiur | Zimedcare';

  if (!token) {
    console.warn(`[smtp-outreach] HOSTINGER_SMTP_PASSWORD not set — reply not sent to ${to}`);
    return 'smtp-skipped';
  }
  if (!mailboxId) {
    console.warn(`[smtp-outreach] HOSTINGER_MAILBOX_ID not set — reply not sent to ${to}`);
    return 'smtp-skipped';
  }

  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.8;white-space:pre-wrap;max-width:680px;">${body}</pre>`;

  const res = await fetch(`${API_BASE}/${mailboxId}/send`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: [to],
      displayName: fromName,
      subject,
      text: body,
      html,
    }),
  });

  // 204 No Content = accepted for delivery
  if (res.status === 204) return 'sent';

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Hostinger API ${res.status}: ${errText}`);
  }

  const json = await res.json().catch(() => ({})) as Record<string, unknown>;
  return String(json.messageId ?? json.id ?? 'sent');
}
