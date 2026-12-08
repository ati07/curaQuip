import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { publishPhoto } from '@/lib/gbp';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runPhotoPublisher());
}

export async function POST() {
  return handle(async () => runPhotoPublisher());
}

export async function runPhotoPublisher() {
  const settings = await prisma.gBPAgentSettings.findUnique({ where: { id: 'default' } });
  if (!settings?.photosEnabled) return { skipped: true, reason: 'photos disabled' };

  // Check 7-day gap — look at the most recently used photo
  const lastUsed = await prisma.gBPPhoto.findFirst({
    where: { usedAt: { not: null } },
    orderBy: { usedAt: 'desc' },
  });
  if (lastUsed?.usedAt) {
    const daysSince = (Date.now() - lastUsed.usedAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 7) {
      return { skipped: true, reason: `last photo was ${daysSince.toFixed(1)} days ago` };
    }
  }

  // Pick the least recently used photo (or oldest upload if none used yet)
  const photo = await prisma.gBPPhoto.findFirst({
    orderBy: [{ usedAt: 'asc' }, { uploadedAt: 'asc' }],
  });

  if (!photo) return { skipped: true, reason: 'no photos in gallery' };

  try {
    await publishPhoto(photo.url);
    await prisma.gBPPhoto.update({
      where: { id: photo.id },
      data: { usedAt: new Date() },
    });
    return { published: true, photoId: photo.id, url: photo.url };
  } catch (err) {
    console.error('[gbp-photos] publish failed', err);
    throw err;
  }
}
