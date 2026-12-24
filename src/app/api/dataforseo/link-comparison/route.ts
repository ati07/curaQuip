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

    // backlinks/summary/live: one task per domain, returns full profile summary
    const settled = await Promise.allSettled(
      body.targets.map(t => dfsPost('backlinks/summary/live', [{ target: t }]))
    );

    return body.targets.map((target, i) => {
      const res = settled[i];
      if (res.status === 'rejected') {
        return { target, backlinks: 0, referringDomains: 0, domainRank: null, spamScore: null, error: String(res.reason) };
      }
      const r = res.value.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
      return {
        target,
        backlinks:        r?.['backlinks']             != null ? Number(r['backlinks'])             : 0,
        referringDomains: r?.['referring_domains']     != null ? Number(r['referring_domains'])     : 0,
        domainRank:       r?.['rank']                  != null ? Number(r['rank'])                  : null,
        spamScore:        r?.['backlinks_spam_score']  != null ? Number(r['backlinks_spam_score'])  : null,
        error: null,
      };
    });
  });
}
