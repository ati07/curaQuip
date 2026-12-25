import { handle, unauthorized } from '@/lib/api-helpers';
import { logCron } from '@/lib/cron-logger';
import { runReviewReplier } from '@/app/api/cron/gbp-reviews/route';
import { runPostScheduler } from '@/app/api/cron/gbp-posts/route';
import { runPhotoPublisher } from '@/app/api/cron/gbp-photos/route';
import { runFollowUps } from '@/app/api/cron/bl-followups/route';
import { runWeeklyBlog } from '@/app/api/cron/weekly-blog/route';
import { runBlAgentCron } from '@/app/api/bl/agent/route';
import { runDealerFollowUps } from '@/app/api/cron/dealer-followups/route';
import { runBlSend } from '@/app/api/cron/bl-send/route';
import { getBLSettings } from '@/app/api/bl/settings/route';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runAll(req));
}

async function runAll(req: Request) {
  const base = new URL(req.url).origin;

  const { dailySendLimit, sendDays, searchThreshold } = await getBLSettings();

  // blAgent runs first so any campaigns it creates are visible to blSend in the same run.
  // All other tasks are independent and run in parallel.
  const [blAgent] = await Promise.allSettled([runBlAgentCron()]);

  const [reviews, posts, photos, followups, weeklyBlog, dealerFollowups, blSend] = await Promise.allSettled([
    runReviewReplier(),
    runPostScheduler(),
    runPhotoPublisher(),
    runFollowUps(),
    runWeeklyBlog(),
    runDealerFollowUps(),
    runBlSend(base, dailySendLimit, sendDays, searchThreshold),
  ]);

  const taskResults: Array<[string, PromiseSettledResult<unknown>]> = [
    ['gbp-reviews', reviews],
    ['gbp-posts', posts],
    ['gbp-photos', photos],
    ['bl-followups', followups],
    ['weekly-blog', weeklyBlog],
    ['bl-agent', blAgent],
    ['dealer-followups', dealerFollowups],
    ['bl-send', blSend],
  ];

  await Promise.allSettled(
    taskResults.map(([task, result]) => {
      if (result.status === 'fulfilled') {
        return logCron(task, 'ok', JSON.stringify(result.value).slice(0, 500));
      }
      return logCron(task, 'error', result.reason instanceof Error ? result.reason.message : String(result.reason));
    })
  );

  const toVal = (r: PromiseSettledResult<unknown>) =>
    r.status === 'fulfilled'
      ? r.value
      : { error: r.reason instanceof Error ? r.reason.message : String(r.reason) };

  return {
    reviews:         toVal(reviews),
    posts:           toVal(posts),
    photos:          toVal(photos),
    followups:       toVal(followups),
    blSend:          toVal(blSend),
    weeklyBlog:      toVal(weeklyBlog),
    blAgent:         toVal(blAgent),
    dealerFollowups: toVal(dealerFollowups),
  };
}
