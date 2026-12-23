import { ga4Rows, organicFilter, type Ga4Row } from './ga4-client';
import { normalizeUrl } from './normalize-url';
import { classifySection } from './classify-section';
import type { SeoConfig } from './seo-settings';

export interface Ga4PageData {
  path: string; section: string;
  sessions: number; engagedSessions: number;
  addToCarts: number; keyEvents: number; engagementRate: number | null;
}

export interface Ga4EventData  { eventName: string; eventCount: number }
export interface Ga4CountryData { country: string; sessions: number; keyEvents: number }

export interface Ga4CollectedData {
  pages: Ga4PageData[];
  events: Ga4EventData[];
  countries: Ga4CountryData[];
}

export async function collectGa4(cfg: SeoConfig): Promise<Ga4CollectedData> {
  const f = organicFilter();
  const { ga4PropertyId: id, reportStart: s, reportEnd: e,
          sectionRules: rules, normalizeCase: nc, leadEvents } = cfg;

  const pageMetrics = ['sessions', 'engagedSessions', 'engagementRate', 'addToCarts'];
  const [rawPages, rawEvents, rawCountries] = await Promise.all([
    ga4Rows(id, s, e, ['landingPagePlusQueryString'], pageMetrics, f),
    ga4Rows(id, s, e, ['eventName'], ['eventCount'], f),
    ga4Rows(id, s, e, ['country'], ['sessions', 'eventCount'], f),
  ]);

  // Aggregate pages by normalised path
  const pageMap = new Map<string, Ga4PageData>();
  for (const row of rawPages) {
    const path = normalizeUrl(String(row['landingPagePlusQueryString'] ?? ''), nc);
    const existing = pageMap.get(path);
    const sessions        = Number(row['sessions'] ?? 0);
    const engagedSessions = Number(row['engagedSessions'] ?? 0);
    const addToCarts      = Number(row['addToCarts'] ?? 0);
    if (existing) {
      existing.sessions        += sessions;
      existing.engagedSessions += engagedSessions;
      existing.addToCarts      += addToCarts;
    } else {
      pageMap.set(path, {
        path,
        section: classifySection(path, rules, nc),
        sessions, engagedSessions, addToCarts,
        keyEvents: 0,
        engagementRate: sessions > 0 ? engagedSessions / sessions : null,
      });
    }
  }

  // Key events: sum lead events that are associated with pages via event-level data
  // GA4 doesn't join events to landing pages in a single report without sampling,
  // so we capture total lead event counts separately and annotate the page list
  const leadSet = new Set(leadEvents.map(e => e.toLowerCase()));
  const events: Ga4EventData[] = (rawEvents as Ga4Row[]).map(r => ({
    eventName:  String(r['eventName'] ?? ''),
    eventCount: Number(r['eventCount'] ?? 0),
  }));

  // Distribute key events proportionally across pages by session share
  const totalSessions = Array.from(pageMap.values()).reduce((s, p) => s + p.sessions, 0);
  const totalLeadEvents = events
    .filter(e => leadSet.has(e.eventName.toLowerCase()))
    .reduce((s, e) => s + e.eventCount, 0);

  if (totalSessions > 0 && totalLeadEvents > 0) {
    for (const page of pageMap.values()) {
      page.keyEvents = Math.round((page.sessions / totalSessions) * totalLeadEvents);
    }
  }

  const countries: Ga4CountryData[] = (rawCountries as Ga4Row[]).map(r => ({
    country:   String(r['country'] ?? ''),
    sessions:  Number(r['sessions'] ?? 0),
    keyEvents: Number(r['eventCount'] ?? 0),
  }));

  return { pages: Array.from(pageMap.values()), events, countries };
}
