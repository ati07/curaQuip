import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { userRepo } from '@/lib/repositories';
import { hashPassword } from '@/lib/auth';
import { sendStaffInvite } from '@/lib/staff-invite';
import { handle, badRequest } from '@/lib/api-helpers';

// Access is gated to ADMIN in proxy.ts (ADMIN_ONLY_PREFIXES).
export const dynamic = 'force-dynamic';

/** List all console users (ADMIN + STAFF). */
export async function GET() {
  return handle(() => userRepo.listStaff());
}

/** Provision a new staff/admin account and email them an invite to set a password. */
export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => null);
    if (!body) return badRequest('Invalid request body.');

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const role = body.role === 'ADMIN' ? 'ADMIN' : body.role === 'STAFF' ? 'STAFF' : null;
    const department = body.department ? String(body.department).trim() : null;
    const location = body.location ? String(body.location).trim() : null;
    const phone = body.phone ? String(body.phone).trim() : null;
    const isActive = body.isActive !== false;

    if (!name || !email) return badRequest('Name and email are required.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return badRequest('Enter a valid email address.');
    if (!role) return badRequest('Role must be ADMIN or STAFF.');

    if (await userRepo.findByEmail(email)) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    // Throwaway password — the invitee sets a real one via the emailed link.
    const passwordHash = await hashPassword(randomBytes(32).toString('hex'));
    const user = await userRepo.createStaff({ email, name, passwordHash, role, department, location, phone, isActive });

    // Send the invite. If the email provider fails, the account still exists;
    // an admin can resend from the Users page.
    let invited = true;
    try {
      await sendStaffInvite({ id: user.id, name: user.name, email: user.email ?? '', role: user.role });
    } catch (mailErr) {
      invited = false;
      console.error('[api/users] invite email failed', mailErr);
    }

    return NextResponse.json({ user, invited }, { status: 201 });
  });
}
