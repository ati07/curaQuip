import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';

export const dynamic = 'force-dynamic';

interface LinkComparisonRequest {
  targets: string[];
  confirmed: boolean;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: LinkComparisonRequest = await req.json();
    if (!body.targets?.length) return badRequest('targets array is required');
    if (body.targets.length > 5) return badRequest('maximum 5 targets for comparison');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost');

    const payload = body.targets.map(t => ({ target: t, confirmed: true }));

    const results = await Promise.all(
      payload.map(p => dfsPost('backlinks/domain_pages_summary/live', [p]))
    );

    return body.targets.map((target, i) => {
      const task = results[i].tasks?.[0];
      const r = task?.result?.[0] as Record<string, unknown> | undefined;
      return {
        target,
        backlinks:         r?.['total_count'] ?? 0,
        referringDomains:  r?.['referring_domains'] ?? 0,
        domainRank:        r?.['rank'] ?? null,
      };
    });
  });
}
