// Google Custom Search JSON API wrapper
export interface SearchResult {
  url: string;
  title: string;
  description: string;
}

/**
 * Google Custom Search JSON API — 100 free queries/day (3,000/month).
 * Requires GOOGLE_CSE_API_KEY + GOOGLE_CSE_ID env vars.
 * Max 10 results per request (Google hard limit).
 */
export async function webSearch(query: string, count = 10): Promise<SearchResult[]> {
  const key = process.env.GOOGLE_CSE_API_KEY;
  const cx  = process.env.GOOGLE_CSE_ID;

  if (!key || !cx) throw new Error('GOOGLE_CSE_API_KEY or GOOGLE_CSE_ID not set');

  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', key);
  url.searchParams.set('cx', cx);
  url.searchParams.set('q', query);
  url.searchParams.set('num', String(Math.min(count, 10))); // Google max is 10

  const res = await fetch(url.toString());

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google CSE ${res.status}: ${body}`);
  }

  const data = await res.json() as {
    items?: { link: string; title: string; snippet: string }[];
  };

  return (data.items ?? []).map((item) => ({
    url: item.link,
    title: item.title,
    description: item.snippet ?? '',
  }));
}
