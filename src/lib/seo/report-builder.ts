import type { Ga4CollectedData } from './ga4-collector';
import type { GscCollectedData } from './gsc-collector';

export interface JoinedPage {
  path: string; section: string;
  // GA4
  sessions: number | null; engagedSessions: number | null;
  addToCarts: number | null; keyEvents: number | null; engagementRate: number | null;
  // GSC
  clicks: number | null; impressions: number | null; ctr: number | null; position: number | null;
  // derived
  purchasesPer100Clicks: number | null;
  source: 'both' | 'ga4_only' | 'gsc_only';
}

export interface SectionSummary {
  section: string;
  gscClicks: number; gscImpressions: number;
  ga4Sessions: number; ga4KeyEvents: number;
  avgPosition: number | null; avgCtr: number | null;
}

export interface ReportOutput {
  joined: JoinedPage[];
  sections: SectionSummary[];
  topLeaky: JoinedPage[];
  hiddenWinners: JoinedPage[];
}

export function buildReport(ga4: Ga4CollectedData, gsc: GscCollectedData): ReportOutput {
  const ga4Map = new Map(ga4.pages.map(p => [p.path, p]));
  const gscMap = new Map(gsc.pages.map(p => [p.path, p]));
  const allPaths = new Set([...ga4Map.keys(), ...gscMap.keys()]);

  const joined: JoinedPage[] = [];

  for (const path of allPaths) {
    const g = ga4Map.get(path) ?? null;
    const s = gscMap.get(path) ?? null;
    const section = g?.section ?? s?.section ?? 'Other';

    const clicks      = s?.clicks ?? null;
    const keyEvents   = g?.keyEvents ?? null;

    joined.push({
      path, section,
      sessions:      g?.sessions      ?? null,
      engagedSessions: g?.engagedSessions ?? null,
      addToCarts:    g?.addToCarts    ?? null,
      keyEvents,
      engagementRate: g?.engagementRate ?? null,
      clicks,
      impressions:   s?.impressions   ?? null,
      ctr:           s?.ctr           ?? null,
      position:      s?.position      ?? null,
      purchasesPer100Clicks: (keyEvents != null && clicks != null && clicks > 0)
        ? (keyEvents / clicks) * 100 : null,
      source: g && s ? 'both' : g ? 'ga4_only' : 'gsc_only',
    });
  }

  // Section summary
  const secMap = new Map<string, SectionSummary>();
  for (const p of joined) {
    const sec = p.section;
    if (!secMap.has(sec)) secMap.set(sec, { section: sec, gscClicks: 0, gscImpressions: 0, ga4Sessions: 0, ga4KeyEvents: 0, avgPosition: null, avgCtr: null });
    const s = secMap.get(sec)!;
    s.gscClicks      += p.clicks ?? 0;
    s.gscImpressions += p.impressions ?? 0;
    s.ga4Sessions    += p.sessions ?? 0;
    s.ga4KeyEvents   += p.keyEvents ?? 0;
  }
  // Impression-weighted avg position + CTR per section
  for (const sec of secMap.values()) {
    const pagesInSec = joined.filter(p => p.section === sec.section && p.impressions && p.impressions > 0);
    if (pagesInSec.length > 0) {
      const totalImpr = pagesInSec.reduce((s, p) => s + (p.impressions ?? 0), 0);
      sec.avgPosition = totalImpr > 0
        ? pagesInSec.reduce((s, p) => s + (p.position ?? 0) * (p.impressions ?? 0), 0) / totalImpr
        : null;
      sec.avgCtr = sec.gscImpressions > 0 ? sec.gscClicks / sec.gscImpressions : null;
    }
  }

  // Top leaky: high GSC clicks, low key events
  const topLeaky = joined
    .filter(p => p.clicks != null && p.clicks > 0)
    .sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0) || (a.keyEvents ?? 0) - (b.keyEvents ?? 0))
    .slice(0, 10);

  // Hidden winners: pages with sessions but no/low GSC impressions
  const hiddenWinners = joined
    .filter(p => p.sessions != null && p.sessions > 0)
    .sort((a, b) => (b.keyEvents ?? 0) - (a.keyEvents ?? 0))
    .slice(0, 10);

  return {
    joined,
    sections: Array.from(secMap.values()).sort((a, b) => b.gscClicks - a.gscClicks),
    topLeaky,
    hiddenWinners,
  };
}
