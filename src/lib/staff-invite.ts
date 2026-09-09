/**
 * Server-only helper: issues a one-time "set your password" link for a
 * staff/admin account and emails it. Reuses the PASSWORD_RESET token type (so
 * the existing reset-password route consumes it) with a longer invite TTL.
 */
import 'server-only';
import { tokenRepo } from '@/lib/repositories';
import { createToken, INVITE_TTL } from '@/lib/tokens';
import { sendEmail, staffInviteEmail, siteUrl } from '@/lib/email';

/**
 * Replaces any outstanding invite/reset token for the user, then emails a fresh
 * invite link. Throws if the email fails to send so callers can surface it.
 */
export async function sendStaffInvite(user: { id: string; name: string; email: string; role: string }): Promise<void> {
  await tokenRepo.deleteForUser(user.id, 'PASSWORD_RESET');
  const { raw, hash } = createToken();
  await tokenRepo.create({
    userId: user.id,
    tokenHash: hash,
    type: 'PASSWORD_RESET',
    expiresAt: new Date(Date.now() + INVITE_TTL),
  });
  const link = `${siteUrl()}/auth/reset-password?token=${raw}`;
  const mail = staffInviteEmail(user.name, link, user.role);
  await sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
}
