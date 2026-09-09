/**
 * Server-only one-time token helpers for email verification and password reset.
 * The raw token is emailed to the user; only its SHA-256 hash is stored, so a
 * database leak can't be replayed. Uses Node crypto (Node runtime routes only).
 */
import 'server-only';
import { randomBytes, createHash } from 'crypto';

export type TokenType = 'EMAIL_VERIFY' | 'PASSWORD_RESET';

/** Token lifetimes (ms). */
export const TOKEN_TTL: Record<TokenType, number> = {
  EMAIL_VERIFY: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET: 60 * 60 * 1000, // 1 hour
};

/**
 * Staff-invite links reuse the PASSWORD_RESET token type (so the reset-password
 * route can consume them) but live longer, since a new hire may not act on the
 * email immediately.
 */
export const INVITE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Generates a URL-safe random token and its storage hash. */
export function createToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString('base64url');
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}
