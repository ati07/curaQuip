import 'server-only';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export interface ActivityEntry {
  event: string;
  source: 'website' | 'dashboard';
  actorName?: string;
  message: string;
  metadata?: Record<string, unknown>;
}

/**
 * Write an activity log entry. Fire-and-forget — never throws, never blocks
 * the calling request. Use this for every significant event (new order, status
 * change, payment link, etc.) so the admin logs page always has a full audit trail.
 */
export function logActivity(entry: ActivityEntry): void {
  prisma.activityLog
    .create({
      data: {
        event: entry.event,
        source: entry.source,
        actorName: entry.actorName ?? null,
        message: entry.message,
        metadata: (entry.metadata ?? {}) as Prisma.InputJsonValue,
      },
    })
    .catch((e) => console.error('[activity-log]', e));
}
