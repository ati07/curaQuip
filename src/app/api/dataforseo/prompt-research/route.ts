import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface PromptResearchRequest {
  seed: string;
  keywords?: string[];
  confirmed: boolean;
  language_code?: string;
  location_code?: number;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: PromptResearchRequest = await req.json();
    if (!body.seed) return badRequest('seed keyword is required');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost');

    const keywords = (body.keywords ?? [body.seed]).map(k => k.trim()).filter(Boolean);
    const langCode = body.language_code ?? 'en';
    const locCode  = body.location_code ?? 2356; // India

    // Run all three in parallel; partial failures still return what succeeded
    const [adsRes, intentRes, aiRes] = await Promise.allSettled([
      // Google Ads: keywords array in ONE task item
      dfsPost('keywords_data/google_ads/search_volume/live', [{
        keywords,
        language_code: langCode,
        location_code: locCode,
      }]),
      // Labs search intent: keyword → informational/navigational/commercial/transactional
      dfsPost('dataforseo_labs/google/search_intent/live', [{ keywords }]),
      // AI keyword data: AI-specific search volume
      dfsPost('ai_optimization/ai_keyword_data/keywords_search_volume/live', [{
        keywords,
        language_code: langCode,
        location_code: locCode,
      }]),
    ]);

    // Google Ads → tasks[0].result[] each item: { keyword, search_volume, cpc, competition }
    type AdsItem = { searchVolume: number | null; cpc: number | null; competition: number | null };
    const adsMap = new Map<string, AdsItem>();
    if (adsRes.status === 'fulfilled') {
      for (const r of (adsRes.value.tasks?.[0]?.result ?? []) as Record<string, unknown>[]) {
        adsMap.set(String(r['keyword'] ?? ''), {
          searchVolume: r['search_volume'] != null ? Number(r['search_volume']) : null,
          cpc:          r['cpc']           != null ? Number(r['cpc'])           : null,
          competition:  r['competition']   != null ? Number(r['competition'])   : null,
        });
      }
    }

    // Labs search intent → tasks[0].result[] each item: { keyword, keyword_intent: { label } }
    const intentMap = new Map<string, string>();
    if (intentRes.status === 'fulfilled') {
      for (const r of (intentRes.value.tasks?.[0]?.result ?? []) as Record<string, unknown>[]) {
        const label = (r['keyword_intent'] as Record<string, unknown> | undefined)?.['label'];
        if (label) intentMap.set(String(r['keyword'] ?? ''), String(label));
      }
    }

    // AI keyword data → tasks[0].result[0].items[] each item: { keyword, ai_search_volume }
    const aiMap = new Map<string, number>();
    if (aiRes.status === 'fulfilled') {
      const wrapper = aiRes.value.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
      for (const r of (wrapper?.['items'] ?? []) as Record<string, unknown>[]) {
        if (r['ai_search_volume'] != null) {
          aiMap.set(String(r['keyword'] ?? ''), Number(r['ai_search_volume']));
        }
      }
    }

    // Merge by keyword
    const rows = keywords.map(kw => {
      const ads = adsMap.get(kw) ?? {};
      return {
        keyword:      kw,
        searchVolume: (ads as AdsItem).searchVolume ?? null,
        cpc:          (ads as AdsItem).cpc          ?? null,
        competition:  (ads as AdsItem).competition  ?? null,
        intent:       intentMap.get(kw) ?? null,
        aiVolume:     aiMap.get(kw)     ?? null,
      };
    });

    const research = await prisma.seoPromptResearch.create({
      data: {
        seed:     body.seed,
        language: langCode,
        location: String(locCode),
        data: {
          adsFailed:    adsRes.status    === 'rejected' ? adsRes.reason?.message    : null,
          intentFailed: intentRes.status === 'rejected' ? intentRes.reason?.message : null,
          aiFailed:     aiRes.status     === 'rejected' ? aiRes.reason?.message     : null,
        } as never,
      },
    });

    if (rows.length > 0) {
      await prisma.seoKeywordRow.createMany({
        data: rows.map(r => ({ ...r, researchId: research.id })),
      });
    }

    return { researchId: research.id, count: rows.length, keywords: rows };
  });
}

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('researchId');
    if (id) {
      return prisma.seoKeywordRow.findMany({
        where:   { researchId: id },
        orderBy: [{ searchVolume: 'desc' }],
      });
    }
    return prisma.seoPromptResearch.findMany({
      orderBy: { ranAt: 'desc' },
      take:    50,
      include: { _count: { select: { keywords: true } } },
    });
  });
}
