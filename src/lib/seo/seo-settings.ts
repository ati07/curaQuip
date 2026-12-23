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

function csvList(val: string | undefined): string[] {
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

export function getSeoConfig(): SeoConfig {
  const ga4PropertyId = process.env.GA4_PROPERTY_ID ?? '';
  const gscProperty   = process.env.GSC_URL_PREFIX_PROPERTY ?? '';

  if (!ga4PropertyId) throw new Error('GA4_PROPERTY_ID is not set');
  if (!gscProperty)   throw new Error('GSC_URL_PREFIX_PROPERTY is not set');

  return {
    ga4PropertyId,
    gscProperty,
    reportStart:  process.env.SEO_REPORT_START_DATE   ?? '2026-09-01',
    reportEnd:    process.env.SEO_REPORT_END_DATE     ?? '2026-11-27',
    compareStart: process.env.SEO_COMPARISON_START_DATE ?? '2025-09-01',
    compareEnd:   process.env.SEO_COMPARISON_END_DATE   ?? '2025-11-27',
    countries:    csvList(process.env.SEO_COUNTRIES ?? 'India'),
    brandTerms:   csvList(process.env.BRAND_TERMS),
    sectionRules: parseSectionRules(process.env.SECTION_RULES),
    leadEvents:   csvList(process.env.LEAD_EVENTS),
    normalizeCase: (process.env.SEO_NORMALIZE_PATH_CASE ?? 'false').toLowerCase() === 'true',
  };
}
