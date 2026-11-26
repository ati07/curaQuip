/**
 * Edge-safe JWT helpers (jose only — no Node built-ins), so this module can be
 * imported by both API route handlers (Node runtime) and middleware (Edge runtime).
 * Do NOT import bcrypt, Prisma, or `server-only` here.
 */
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'cq_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days (seconds)

export type Role = 'ADMIN' | 'STAFF' | 'CUSTOMER';

export interface SessionPayload {
  sub: string; // user id
  email?: string;
  name: string;
  role: Role;
  phone?: string;
}

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email, name: payload.name, role: payload.role, phone: payload.phone })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || '7d')
    .sign(secretKey());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub || !payload.role) return null;
    return {
      sub: payload.sub,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as Role,
      phone: payload.phone as string | undefined,
    };
  } catch {
    return null;
  }
}
