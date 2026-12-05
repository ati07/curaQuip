import { handle, unauthorized } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Single daily cron entry-point — runs all GBP agent tasks in sequence.
// Each task enforces its own timing gap internally (reviews: every run,
// posts: 3-day gap, photos: 7-day gap), so calling them daily is correct.
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runAll(req));
}

async function runAll(req: Request) {
  const base = new URL(req.url).origin;
  const headers = { authorization: `Bearer ${process.env.CRON_SECRET}` };

  const [reviews, posts, photos] = await Promise.allSettled([
    fetch(`${base}/api/cron/gbp-reviews`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-posts`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-photos`, { headers }).then((r) => r.json()),
  ]);

  return {
    reviews: reviews.status === 'fulfilled' ? reviews.value : { error: String(reviews.reason) },
    posts:   posts.status   === 'fulfilled' ? posts.value   : { error: String(posts.reason) },
    photos:  photos.status  === 'fulfilled' ? photos.value  : { error: String(photos.reason) },
  };
}
