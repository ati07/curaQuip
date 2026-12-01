import { NextResponse } from 'next/server';
import { userRepo } from '@/lib/repositories';
import { getSession } from '@/lib/auth';
import { sendStaffInvite } from '@/lib/staff-invite';
import { handle, badRequest, notFound } from '@/lib/api-helpers';

// Access is gated to ADMIN in proxy.ts (ADMIN_ONLY_PREFIXES).
export const dynamic = 'force-dynamic';

const forbidden = (message: string) => NextResponse.json({ error: message }, { status: 403 });

/** Would this change strip the last remaining admin who can sign in? */
async function wouldRemoveLastAdmin(target: { role: string; isActive: boolean }): Promise<boolean> {
  if (target.role !== 'ADMIN' || !target.isActive) return false;
  return (await userRepo.countActiveAdmins()) <= 1;
}

/** Update a staff member's name, department, role, or active status. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const session = await getSession();
    const target = await userRepo.getSafeById(id);
    if (!target || target.role === 'CUSTOMER') return notFound('User not found.');

    const body = await req.json().catch(() => null);
    if (!body) return badRequest('Invalid request body.');

    const updates: { name?: string; department?: string | null; location?: string | null; phone?: string | null; role?: 'ADMIN' | 'STAFF'; isActive?: boolean } = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return badRequest('Name cannot be empty.');
      updates.name = name;
    }
    if (body.department !== undefined) {
      updates.department = body.department ? String(body.department).trim() : null;
    }
    if (body.location !== undefined) {
      updates.location = body.location ? String(body.location).trim() : null;
    }
    if (body.phone !== undefined) {
      updates.phone = body.phone ? String(body.phone).trim() : null;
    }
    if (body.role !== undefined) {
      if (body.role !== 'ADMIN' && body.role !== 'STAFF') return badRequest('Role must be ADMIN or STAFF.');
      updates.role = body.role;
    }
    if (body.isActive !== undefined) {
      updates.isActive = !!body.isActive;
    }

    // Guard against locking every admin out of the console.
    const demoting = updates.role !== undefined && updates.role !== 'ADMIN';
    const deactivating = updates.isActive === false;
    if ((demoting || deactivating) && (await wouldRemoveLastAdmin(target))) {
      return forbidden('You cannot demote or disable the last active administrator.');
    }
    // Don't let an admin lock themselves out mid-session.
    if (session?.sub === id && (demoting || deactivating)) {
      return forbidden('You cannot change your own role or disable your own account.');
    }

    const updated = await userRepo.updateStaff(id, updates);
    return { user: updated };
  });
}

/** Resend the "set your password" invite email. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const target = await userRepo.getSafeById(id);
    if (!target || target.role === 'CUSTOMER') return notFound('User not found.');
    try {
      await sendStaffInvite({ id: target.id, name: target.name, email: target.email ?? '', role: target.role });
    } catch (mailErr) {
      console.error('[api/users/:id] resend invite failed', mailErr);
      return NextResponse.json({ error: 'Could not send the invite email.' }, { status: 502 });
    }
    return { success: true };
  });
}

/** Remove a staff member. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const session = await getSession();
    const target = await userRepo.getSafeById(id);
    if (!target || target.role === 'CUSTOMER') return notFound('User not found.');

    if (session?.sub === id) return forbidden('You cannot remove your own account.');
    if (await wouldRemoveLastAdmin(target)) {
      return forbidden('You cannot remove the last active administrator.');
    }

    await userRepo.delete(id);
    return { success: true };
  });
}
