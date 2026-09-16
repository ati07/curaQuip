/**
 * Server-only transactional email. Uses the Resend REST API when
 * RESEND_API_KEY is configured (no SDK dependency — plain fetch, mirroring the
 * Razorpay helper). In development without a key, the message is logged to the
 * server console so auth flows work end-to-end without a provider.
 */
import 'server-only';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/** The public site origin used to build absolute links in emails. */
export function siteUrl(): string {
  // Prefer the explicitly-configured public URL. Fall back to the Vercel-provided
  // production domain so links never point at localhost when NEXT_PUBLIC_SITE_URL
  // is missing in production. Localhost is the last resort (local dev).
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const base = explicit || (vercel ? `https://${vercel}` : 'http://localhost:3000');
  return base.replace(/\/$/, '');
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Zimedcare <onboarding@resend.dev>';

  if (!apiKey) {
    // Dev fallback — surface the message (and any embedded link) in the logs.
    console.warn(
      `[email] RESEND_API_KEY not set — email not sent.\n  to: ${to}\n  subject: ${subject}\n  ${text ?? html}`
    );
    return;
  }

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, html, text }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Email send failed (${res.status}): ${detail}`);
  }
}

// ---------- Templates ----------

function shell(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;padding:32px 24px;">
      <div style="font-weight:800;font-size:20px;color:#0f172a;margin-bottom:24px;">Zimedcare <span style="color:#0d9488;">Medical Systems</span></div>
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px 24px;color:#334155;font-size:14px;line-height:1.6;">
        <h1 style="font-size:18px;color:#0f172a;margin:0 0 12px;">${title}</h1>
        ${body}
      </div>
      <div style="color:#94a3b8;font-size:11px;margin-top:20px;text-align:center;">Zimedcare Medical Systems • Sales · Rental · Repair</div>
    </div>
  </body></html>`;
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px;margin:16px 0;">${label}</a>`;
}

export function verificationEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const subject = 'Verify your Zimedcare email address';
  const html = shell(
    'Confirm your email',
    `<p>Hi ${name || 'there'},</p>
     <p>Thanks for creating a Zimedcare account. Please confirm this email address to secure your account.</p>
     ${button(link, 'Verify email address')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`
  );
  const text = `Verify your Zimedcare email address: ${link} (expires in 24 hours)`;
  return { subject, html, text };
}

export function staffInviteEmail(
  name: string,
  link: string,
  role: string
): { subject: string; html: string; text: string } {
  const roleLabel = role === 'ADMIN' ? 'Administrator' : 'Staff';
  const subject = 'You have been invited to the Zimedcare console';
  const html = shell(
    'Set up your account',
    `<p>Hi ${name || 'there'},</p>
     <p>An administrator has created a Zimedcare console account for you with <b>${roleLabel}</b> access. Choose a password to activate your account and sign in.</p>
     ${button(link, 'Set your password')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 7 days. If you weren't expecting this invitation, you can ignore this email.</p>`
  );
  const text = `You've been invited to the Zimedcare console (${roleLabel}). Set your password: ${link} (expires in 7 days)`;
  return { subject, html, text };
}

export function passwordResetEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const subject = 'Reset your Zimedcare password';
  const html = shell(
    'Reset your password',
    `<p>Hi ${name || 'there'},</p>
     <p>We received a request to reset your Zimedcare password. Click below to choose a new one.</p>
     ${button(link, 'Reset password')}
     <p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br><a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:12px;color:#64748b;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email — your password won't change.</p>`
  );
  const text = `Reset your Zimedcare password: ${link} (expires in 1 hour)`;
  return { subject, html, text };
}
