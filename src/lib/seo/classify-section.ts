import { normalizeUrl } from './normalize-url';
import type { SectionRule } from './seo-settings';

export function classifySection(rawPath: string, rules: SectionRule[], normalizeCase = false): string {
  const path = (normalizeUrl(rawPath, normalizeCase).replace(/\/+$/, '') || '/');

  // Special wildcard patterns that must be checked before prefix rules
  if (path.startsWith('/location/') && path.endsWith('/repair')) return 'Location Repair';
  if (path.startsWith('/location/') && path.endsWith('/rent'))   return 'Location Rental';

  for (const { name, prefix } of rules) {
    // Skip wildcard entries — handled above
    if (prefix.includes('*')) continue;

    const p = normalizeUrl(prefix, normalizeCase).replace(/\/+$/, '') || '/';

    // Avoid matching /repair/brand/* as general Repair Services
    if (name === 'Repair Services' && path.startsWith('/repair/brand')) continue;

    if (path === p || path.startsWith(p + '/')) return name;
  }

  return 'Other';
}
