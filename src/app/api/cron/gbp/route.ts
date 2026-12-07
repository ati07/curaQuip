import { handle, unauthorized } from '@/lib/api-helpers';
import { logCron } from '@/lib/cron-logger';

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

  // bl-send is slow (search+scrape+draft+send can exceed 60s on Hobby).
  // Fire it without awaiting — it runs as its own function invocation and
  // self-logs its result to CronLog when done.
  fetch(`${base}/api/cron/bl-send`, { headers }).catch(() => {});
  fetch(`${base}/api/dealer/agent`, { method: 'POST', headers: postHeaders }).catch(() => {});

  // All remaining tasks are fast and run in parallel.
  const [reviews, posts, photos, followups, weeklyBlog, blAgent, dealerFollowups] = await Promise.allSettled([
    fetch(`${base}/api/cron/gbp-reviews`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-posts`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/gbp-photos`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/bl-followups`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/cron/weekly-blog`, { headers }).then((r) => r.json()),
    fetch(`${base}/api/bl/agent`, { method: 'POST', headers: postHeaders }).then((r) => r.json()),
    fetch(`${base}/api/cron/dealer-followups`, { headers }).then((r) => r.json()),
  ]);

  const taskResults: Array<[string, PromiseSettledResult<unknown>]> = [
    ['gbp-reviews', reviews],
    ['gbp-posts', posts],
    ['gbp-photos', photos],
    ['bl-followups', followups],
    ['weekly-blog', weeklyBlog],
    ['bl-agent', blAgent],
    ['dealer-followups', dealerFollowups],
  ];

  await Promise.allSettled(
    taskResults.map(([task, result]) => {
      if (result.status === 'fulfilled') {
        const val = result.value as Record<string, unknown>;
        const msg = val?.error
          ? `error: ${val.error}`
          : JSON.stringify(val).slice(0, 500);
        return logCron(task, val?.error ? 'error' : 'ok', msg);
      }
      return logCron(task, 'error', String(result.reason));
    })
  );

  return {
    reviews:    reviews.status    === 'fulfilled' ? reviews.value    : { error: String(reviews.reason) },
    posts:      posts.status      === 'fulfilled' ? posts.value      : { error: String(posts.reason) },
    photos:     photos.status     === 'fulfilled' ? photos.value     : { error: String(photos.reason) },
    followups:  followups.status  === 'fulfilled' ? followups.value  : { error: String(followups.reason) },
    blSend:          'started',
    weeklyBlog:      weeklyBlog.status      === 'fulfilled' ? weeklyBlog.value      : { error: String(weeklyBlog.reason) },
    blAgent:         blAgent.status         === 'fulfilled' ? blAgent.value         : { error: String(blAgent.reason) },
    dealerFollowups: dealerFollowups.status === 'fulfilled' ? dealerFollowups.value : { error: String(dealerFollowups.reason) },
  };
}
