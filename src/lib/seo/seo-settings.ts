import { prisma } from '@/lib/prisma';

export interface SectionRule { name: string; prefix: string }

export interface SeoConfig {
  ga4PropertyId: string;
  gscProperty: string;
  reportStart: string;
  reportEnd: string;
  compareStart: string;
  compareEnd: string;
  countries: string[];
  brandTerms: string[];
  sectionRules: SectionRule[];
  leadEvents: string[];
  normalizeCase: boolean;
}

export function csvList(val: string | undefined | null): string[] {
  if (!val) return [];
  return val.split(',').map(s => s.trim()).filter(Boolean);
}

function parseSectionRules(val: string | undefined): SectionRule[] {
  if (!val) return [];
  return val.split(';').flatMap(item => {
    const eq = item.indexOf('=');
    if (eq === -1) return [];
    return [{ name: item.slice(0, eq).trim(), prefix: item.slice(eq + 1).trim() }];
  });
}

const SETTINGS_ID = 'default';

/** Reads the editable SEO settings from DB (seeds defaults on first run). */
export async function getSeoConfig(): Promise<SeoConfig> {
  const ga4PropertyId = process.env.GA4_PROPERTY_ID ?? '';
  const gscProperty   = process.env.GSC_URL_PREFIX_PROPERTY ?? '';

  if (!ga4PropertyId) throw new Error('GA4_PROPERTY_ID is not set in environment');
  if (!gscProperty)   throw new Error('GSC_URL_PREFIX_PROPERTY is not set in environment');

  // Seed defaults from env on first run; subsequent saves come from the UI.
  const stored = await prisma.seoSettings.upsert({
    where:  { id: SETTINGS_ID },
    create: {
      id:          SETTINGS_ID,
      reportStart:  process.env.SEO_REPORT_START_DATE       ?? '2026-09-01',
      reportEnd:    process.env.SEO_REPORT_END_DATE         ?? '2026-12-24',
      compareStart: process.env.SEO_COMPARISON_START_DATE   ?? '2025-09-01',
      compareEnd:   process.env.SEO_COMPARISON_END_DATE     ?? '2025-12-24',
      brandTerms:   '',
      leadEvents:   process.env.LEAD_EVENTS ?? '',
    },
    update: {},
  });

  return {
    ga4PropertyId,
    gscProperty,
    reportStart:  stored.reportStart,
    reportEnd:    stored.reportEnd,
    compareStart: stored.compareStart,
    compareEnd:   stored.compareEnd,
    countries:    csvList(process.env.SEO_COUNTRIES ?? 'India'),
    brandTerms:   csvList(stored.brandTerms),
    sectionRules: parseSectionRules(process.env.SECTION_RULES),
    leadEvents:   csvList(stored.leadEvents),
    normalizeCase: (process.env.SEO_NORMALIZE_PATH_CASE ?? 'false').toLowerCase() === 'true',
  };
}

/** Saves user-editable fields back to DB. */
export async function saveSeoConfig(patch: {
  reportStart?: string;
  reportEnd?: string;
  compareStart?: string;
  compareEnd?: string;
  brandTerms?: string;
  leadEvents?: string;
}) {
  return prisma.seoSettings.upsert({
    where:  { id: SETTINGS_ID },
    create: {
      id:          SETTINGS_ID,
      reportStart:  patch.reportStart  ?? '2026-09-01',
      reportEnd:    patch.reportEnd    ?? '2026-12-24',
      compareStart: patch.compareStart ?? '2025-09-01',
      compareEnd:   patch.compareEnd   ?? '2025-12-24',
      brandTerms:   patch.brandTerms   ?? '',
      leadEvents:   patch.leadEvents   ?? '',
    },
    update: patch,
  });
}
