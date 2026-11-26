import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { userRepo, customerRepo } from '@/lib/repositories';
import type { Role } from '@/lib/jwt';
import type { Customer } from '@/types';

export const dynamic = 'force-dynamic';

function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
}

export async function POST(req: Request) {
  try {
    const { phone, code } = await req.json();
    if (!phone?.trim() || !code?.trim()) {
      return NextResponse.json({ error: 'Phone and OTP code are required.' }, { status: 400 });
    }

    const normPhone = normalisePhone(String(phone).trim());

    // Find the latest unexpired, unverified OTP for this phone.
    const otpRow = await prisma.otpCode.findFirst({
      where: { phone: normPhone, verified: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRow) {
      return NextResponse.json({ error: 'OTP expired or not found. Please request a new one.' }, { status: 400 });
    }

    // Guard against brute-force: max 5 attempts per OTP.
    if (otpRow.attempts >= 5) {
      await prisma.otpCode.delete({ where: { id: otpRow.id } });
      return NextResponse.json({ error: 'Too many incorrect attempts. Please request a new OTP.' }, { status: 400 });
    }

    if (otpRow.code !== String(code).trim()) {
      await prisma.otpCode.update({ where: { id: otpRow.id }, data: { attempts: { increment: 1 } } });
      return NextResponse.json({ error: 'Incorrect OTP. Please try again.' }, { status: 400 });
    }

    // OTP is correct — mark as verified.
    await prisma.otpCode.update({ where: { id: otpRow.id }, data: { verified: true } });

    // Check if a user with this phone already exists → sign them in.
    // Try User.phone column first (new OTP-registered users), then fall back to
    // searching the Customer JSON data (existing users who registered before OTP
    // was added — their phone is stored in Customer.data, not User.phone).
    let user = await userRepo.findByPhone(normPhone);

    if (!user) {
      // Existing users may have stored phone in various formats; try the most common.
      const phoneVariants = [normPhone, `91${normPhone}`, `+91${normPhone}`, `+91 ${normPhone}`];
      const customerRow = await prisma.customer.findFirst({
        where: { OR: phoneVariants.map((p) => ({ data: { path: ['phone'], equals: p } })) },
      });
      if (customerRow?.email) {
        user = await userRepo.findByEmail(customerRow.email);
      }
    }

    if (user && user.isActive) {
      const profile = user.role === 'CUSTOMER' ? await customerRepo.getByPhone(normPhone) ?? await customerRepo.getByEmail(user.email ?? '') : null;
      await createSession({
        sub: user.id,
        email: user.email ?? '',
        name: user.name,
        role: user.role as Role,
        phone: normPhone,
      });
      // Backfill User.phone so future OTP logins hit the fast path.
      await prisma.user.update({
        where: { id: user.id },
        data: { phone: user.phone ?? normPhone, phoneVerified: new Date() },
      });
      return NextResponse.json({
        newUser: false,
        user: { id: user.id, name: user.name, email: user.email ?? '', phone: normPhone, role: user.role },
        profile,
      });
    }

    // No existing user — auto-create a minimal Customer account (phone-only).
    // Always CUSTOMER; never open admin routes for auto-created accounts.
    const newUserRow = await userRepo.create({
      phone: normPhone,
      name: 'Customer',
      role: 'CUSTOMER',
    });
    await prisma.user.update({
      where: { id: newUserRow.id },
      data: { phoneVerified: new Date() },
    });
    const newCustomer: Customer = {
      id: `cust-${Date.now()}`,
      name: 'Customer',
      email: '',
      phone: normPhone,
      totalOrders: 0,
      activeRentals: 0,
      totalSpent: 0,
      addresses: [],
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    await customerRepo.create(newCustomer);
    await createSession({
      sub: newUserRow.id,
      email: '',
      name: 'Customer',
      role: 'CUSTOMER',
      phone: normPhone,
    });
    return NextResponse.json({
      newUser: false,
      user: { id: newUserRow.id, name: 'Customer', email: '', phone: normPhone, role: 'CUSTOMER' },
      profile: newCustomer,
    });
  } catch (err) {
    console.error('[api/auth/verify-otp]', err);
    return NextResponse.json({ error: 'Verification failed. Please try again.' }, { status: 500 });
  }
}
