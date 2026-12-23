import { gscRows, type GscRow } from './gsc-client';
import { normalizeUrl } from './normalize-url';
import { classifySection } from './classify-section';
import type { SeoConfig } from './seo-settings';

export interface GscPageData {
  path: string; section: string;
  clicks: number; impressions: number; ctr: number | null; position: number | null;
}

export interface GscQueryData {
  path: string; query: string;
  clicks: number; impressions: number; ctr: number | null; position: number | null;
  brandClass: string;
}

export interface GscCollectedData {
  pages: GscPageData[];
  queries: GscQueryData[];
}

function extractKeys(row: GscRow): string[] {
  const k = row['keys'];
  if (Array.isArray(k)) return k.map(String);
  return [];
}

export async function collectGsc(cfg: SeoConfig): Promise<GscCollectedData> {
  const { gscProperty: site, reportStart: s, reportEnd: e,
          sectionRules: rules, normalizeCase: nc, brandTerms } = cfg;

  const [rawPages, rawQueries] = await Promise.all([
    gscRows(site, s, e, ['page']),
    gscRows(site, s, e, ['page', 'query']),
  ]);

  // Aggregate pages
  const pageMap = new Map<string, GscPageData>();
  for (const row of rawPages) {
    const keys = extractKeys(row);
    if (!keys.length) continue;
    const path   = normalizeUrl(keys[0], nc);
    const clicks = Number(row['clicks'] ?? 0);
    const impr   = Number(row['impressions'] ?? 0);
    const pos    = Number(row['position'] ?? 0);
    const existing = pageMap.get(path);
    if (existing) {
      const totalImpr = existing.impressions + impr;
      existing.position = totalImpr > 0
        ? ((existing.position ?? 0) * existing.impressions + pos * impr) / totalImpr
        : null;
      existing.clicks      += clicks;
      existing.impressions += impr;
      existing.ctr          = existing.impressions > 0 ? existing.clicks / existing.impressions : null;
    } else {
      pageMap.set(path, {
        path, section: classifySection(path, rules, nc),
        clicks, impressions: impr,
        ctr: impr > 0 ? clicks / impr : null,
        position: pos || null,
      });
    }
  }

  // Build query rows
  const queries: GscQueryData[] = rawQueries.map(row => {
    const keys  = extractKeys(row);
    const path  = normalizeUrl(keys[0] ?? '', nc);
    const query = keys[1] ?? '';
    const bc    = brandTerms.length === 0 ? 'UNAVAILABLE'
      : brandTerms.some(t => query.toLowerCase().includes(t.toLowerCase())) ? 'BRAND' : 'NON-BRAND';
    const impr = Number(row['impressions'] ?? 0);
    const cl   = Number(row['clicks'] ?? 0);
    return {
      path, query,
      clicks: cl, impressions: impr,
      ctr: impr > 0 ? cl / impr : null,
      position: Number(row['position'] ?? 0) || null,
      brandClass: bc,
    };
  });

  return { pages: Array.from(pageMap.values()), queries };
}
