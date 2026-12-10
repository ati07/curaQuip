/**
 * Hostinger SMTP sender for outreach AI replies.
 * Used by dealer and BL webhook handlers so replies don't consume
 * the Resend daily quota (which is reserved for cold outreach blasts).
 *
 * Required env vars:
 *   OUTREACH_FROM_EMAIL   e.g. info@zimedcare.com
 *   OUTREACH_FROM_NAME    e.g. Atiur | Zimedcare
 *   HOSTINGER_SMTP_PASSWORD  Hostinger mailbox password
 */
import 'server-only';
import nodemailer from 'nodemailer';

function makeTransporter() {
  const user = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  const pass = process.env.HOSTINGER_SMTP_PASSWORD;
  if (!pass) return null;
  return nodemailer.createTransport({
    host: 'smtp.hostinger.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  });
}

export async function sendOutreachReply(
  to: string,
  subject: string,
  body: string,
): Promise<string> {
  const fromName  = process.env.OUTREACH_FROM_NAME  || 'Atiur | Zimedcare';
  const fromEmail = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.8;white-space:pre-wrap;max-width:680px;">${body}</pre>`;

  const transporter = makeTransporter();
  if (!transporter) {
    console.warn(`[smtp-outreach] HOSTINGER_SMTP_PASSWORD not set — reply not sent to ${to}`);
    return 'smtp-skipped';
  }

  const info = await transporter.sendMail({
    from: `${fromName} <${fromEmail}>`,
    to,
    subject,
    text: body,
    html,
  });

  return info.messageId ?? 'sent';
}
