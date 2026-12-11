import { prisma } from '@/lib/prisma';

const MONTHLY_LIMIT = 1000;

interface BraveUsage {
  month: string;
  count: number;
}

function currentMonth(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function braveResetDate(): string {
  const d = new Date();
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return next.toISOString().split('T')[0];
}

export async function getBraveUsage(): Promise<{ count: number; remaining: number }> {
  const settings = await prisma.settings.findUnique({ where: { id: 'site' } });
  const data = (settings?.data as Record<string, unknown>) ?? {};
  const usage = (data.braveUsage as BraveUsage | undefined) ?? { month: '', count: 0 };
  const month = currentMonth();
  const count = usage.month === month ? usage.count : 0;
  return { count, remaining: MONTHLY_LIMIT - count };
}

// Call once at the end of a search run with the actual number of API calls made.
export async function consumeBraveBudget(calls: number): Promise<{ remaining: number }> {
  const settings = await prisma.settings.findUnique({ where: { id: 'site' } });
  const data = (settings?.data as Record<string, unknown>) ?? {};
  const usage = (data.braveUsage as BraveUsage | undefined) ?? { month: '', count: 0 };
  const month = currentMonth();
  const count = usage.month === month ? usage.count : 0;
  const newCount = count + calls;

  await prisma.settings.upsert({
    where: { id: 'site' },
    update: { data: { ...data, braveUsage: { month, count: newCount } } },
    create: { id: 'site', data: { braveUsage: { month, count: newCount } } },
  });

  return { remaining: MONTHLY_LIMIT - newCount };
}
