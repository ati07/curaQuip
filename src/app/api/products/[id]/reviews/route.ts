import { productRepo } from '@/lib/repositories';
import { handle, notFound, badRequest, created } from '@/lib/api-helpers';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * POST /api/products/[id]/reviews — submit a product review.
 * Any signed-in user may post (enforced in proxy.ts). Authorship is taken
 * from the session server-side, so the client can only supply rating + comment.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const session = await getSession();
    if (!session) return badRequest('You must be signed in to review.');

    const body = (await req.json().catch(() => ({}))) as {
      rating?: number;
      comment?: string;
    };

    const rating = Number(body.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return badRequest('Rating must be between 1 and 5.');
    }
    const comment = (body.comment ?? '').trim();
    if (!comment) return badRequest('Review comment is required.');
    if (comment.length > 2000) return badRequest('Review is too long (max 2000 characters).');

    const author = session.name?.trim() || session.email || session.phone || 'Customer';
    const updated = await productRepo.addReview(id, {
      author,
      rating: Math.round(rating),
      comment,
    });
    if (!updated) return notFound('Product not found');

    // Return the newly-added review (freshest is first) so the client can render it.
    return created(updated.reviews[0]);
  });
}
