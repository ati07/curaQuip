/** Strip query string and fragment; deduplicate slashes; preserve root "/". */
export function normalizeUrl(value: string, normalizeCase = false): string {
  if (!value) return '/';
  let path: string;
  try {
    const base = value.startsWith('http') ? value : `https://x${value.startsWith('/') ? '' : '/'}${value}`;
    path = new URL(base).pathname;
  } catch {
    path = value.split('?')[0].split('#')[0];
  }
  path = path.replace(/\/+/g, '/') || '/';
  if (normalizeCase) path = path.toLowerCase();
  if (path !== '/') path = path.replace(/\/+$/, '');
  return path || '/';
}
