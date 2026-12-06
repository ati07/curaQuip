import { handle, unauthorized } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// Single daily cron entry-point — runs all scheduled tasks in sequence.
// GBP tasks enforce their own timing gaps internally.
// bl-followups runs every day; weekly-blog self-gates to Mondays only.
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runAll(req));
}

async function runAll(req: Request) {
  const base = new URL(req.url).origin;
  const headers = { authorization: `Bearer ${process.env.CRON_SECRET}` };

  const postHeaders = { ...headers, 'Content-Type': 'application/json' };

  const [reviews, posts, photos, followups, blSend, weeklyBlog, blAgent] = await Promise.allSettled([
    fetch(`${base}/api/cron/gbp-reviews`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-posts`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-photos`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/bl-followups`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/bl-send`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/weekly-blog`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/bl/agent`, { method: 'POST', headers: postHeaders }).then((r) => r.json()),
  ]);

  return {
    reviews:    reviews.status    === 'fulfilled' ? reviews.value    : { error: String(reviews.reason) },
    posts:      posts.status      === 'fulfilled' ? posts.value      : { error: String(posts.reason) },
    photos:     photos.status     === 'fulfilled' ? photos.value     : { error: String(photos.reason) },
    followups:  followups.status  === 'fulfilled' ? followups.value  : { error: String(followups.reason) },
    blSend:     blSend.status     === 'fulfilled' ? blSend.value     : { error: String(blSend.reason) },
    weeklyBlog: weeklyBlog.status === 'fulfilled' ? weeklyBlog.value : { error: String(weeklyBlog.reason) },
    blAgent:    blAgent.status    === 'fulfilled' ? blAgent.value    : { error: String(blAgent.reason) },
  };
}
