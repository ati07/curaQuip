import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export interface BLSettings {
  dailySendLimit: number;
  sendDays: number[];
  searchThreshold: number;
}

export const BL_DEFAULTS: BLSettings = {
  dailySendLimit: 30,
  sendDays: [1, 2, 3, 4],
  searchThreshold: 50,
};

export async function getBLSettings(): Promise<BLSettings> {
  try {
    const row = await prisma.settings.findUnique({ where: { id: 'site' } });
    const bl = ((row?.data as Record<string, unknown>)?.bl ?? {}) as Partial<BLSettings>;
    return {
      dailySendLimit: typeof bl.dailySendLimit === 'number' ? bl.dailySendLimit : BL_DEFAULTS.dailySendLimit,
      sendDays: Array.isArray(bl.sendDays) ? bl.sendDays : BL_DEFAULTS.sendDays,
      searchThreshold: typeof bl.searchThreshold === 'number' ? bl.searchThreshold : BL_DEFAULTS.searchThreshold,
    };
  } catch {
    return BL_DEFAULTS;
  }
}

export async function GET() {
  return handle(getBLSettings);
}

export async function PATCH(req: Request) {
  return handle(async () => {
    const body = await req.json() as Partial<BLSettings>;

    if (body.dailySendLimit !== undefined) {
      if (typeof body.dailySendLimit !== 'number' || body.dailySendLimit < 1 || body.dailySendLimit > 200) {
        return badRequest('dailySendLimit must be 1–200');
      }
    }
    if (body.searchThreshold !== undefined) {
      if (typeof body.searchThreshold !== 'number' || body.searchThreshold < 1 || body.searchThreshold > 100) {
        return badRequest('searchThreshold must be 1–100');
      }
    }
    if (body.sendDays !== undefined) {
      if (!Array.isArray(body.sendDays) || body.sendDays.some((d) => d < 0 || d > 6)) {
        return badRequest('sendDays must be array of 0–6');
      }
    }

    const existing = await prisma.settings.findUnique({ where: { id: 'site' } });
    const currentData = (existing?.data as Record<string, unknown>) ?? {};
    const currentBl = (currentData.bl as Partial<BLSettings>) ?? {};

    const newBl: BLSettings = {
      dailySendLimit: body.dailySendLimit ?? currentBl.dailySendLimit ?? BL_DEFAULTS.dailySendLimit,
      sendDays: body.sendDays ?? currentBl.sendDays ?? BL_DEFAULTS.sendDays,
      searchThreshold: body.searchThreshold ?? currentBl.searchThreshold ?? BL_DEFAULTS.searchThreshold,
    };

    const merged = { ...currentData, bl: newBl } as unknown as Parameters<typeof prisma.settings.upsert>[0]['create']['data'];
    await prisma.settings.upsert({
      where: { id: 'site' },
      create: { id: 'site', data: merged },
      update: { data: merged },
    });

    return newBl;
  });
}
