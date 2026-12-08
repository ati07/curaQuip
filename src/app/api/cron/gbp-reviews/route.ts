import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { listReviews, replyToReview, STAR_MAP, type GBPReview } from '@/lib/gbp';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runReviewReplier());
}

export async function POST() {
  try {
    const result = await runReviewReplier();
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function runReviewReplier() {
  const settings = await prisma.gBPAgentSettings.findUnique({ where: { id: 'default' } });
  if (!settings?.agentEnabled) return { skipped: true, reason: 'agent is off' };
  if (!settings.reviewsEnabled) return { skipped: true, reason: 'reviews disabled' };

  const { reviews } = await listReviews();
  if (!reviews?.length) return { replied: 0 };

  const existing = await prisma.gBPReviewLog.findMany({ select: { reviewId: true } });
  const repliedIds = new Set(existing.map((r) => r.reviewId));
  const pending = reviews.filter((r) => !r.reviewReply && !repliedIds.has(r.name));

  let replied = 0;
  for (const review of pending) {
    try {
      const aiReply = await generateReply(review, settings.replyTone, settings.aiProvider);
      await replyToReview(review.reviewId, aiReply);
      await prisma.gBPReviewLog.create({
        data: {
          reviewId: review.name,
          authorName: review.reviewer.displayName,
          starRating: STAR_MAP[review.starRating],
          reviewText: review.comment ?? null,
          aiReply,
          status: 'sent',
        },
      });
      replied++;
    } catch (err) {
      console.error('[gbp-reviews] reply failed', review.name, err);
      await prisma.gBPReviewLog.create({
        data: {
          reviewId: review.name,
          authorName: review.reviewer.displayName,
          starRating: STAR_MAP[review.starRating],
          reviewText: review.comment ?? null,
          aiReply: '',
          status: 'failed',
        },
      });
    }
  }

  return { replied, pending: pending.length };
}

async function generateReply(review: GBPReview, tone: string, provider: string): Promise<string> {
  const stars = STAR_MAP[review.starRating];
  const reviewText = review.comment ?? '(no written review)';
  const toneNote =
    tone === 'friendly' ? 'warm and friendly'
    : tone === 'formal' ? 'formal and professional'
    : 'professional but approachable';

  return generateText(
    `You are the owner of Zimedcare, a medical equipment company in Mumbai (Bhayandar East) that provides oxygen concentrators, CPAP/BiPAP, hospital beds and repair services.

Write a ${toneNote} reply to this Google review. Keep it under 150 words. Do not use emojis. Do not make up specific facts. Address the reviewer by their first name if possible.

Reviewer: ${review.reviewer.displayName}
Star rating: ${stars}/5
Review: "${reviewText}"

Write only the reply text, nothing else.`,
    provider,
  );
}
