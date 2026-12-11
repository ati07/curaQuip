// Brave Search API — 2,000 free queries/month (recurring).
// Requires BRAVE_SEARCH_API_KEY env var.
// Max 20 results per request.

export interface SearchResult {
  url: string;
  title: string;
  description: string;
}

export async function webSearch(query: string, count = 10): Promise<SearchResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw new Error('BRAVE_SEARCH_API_KEY not set');

  const url = new URL('https://api.search.brave.com/res/v1/web/search');
  url.searchParams.set('q', query);
  url.searchParams.set('count', String(Math.min(count, 20)));

  const res = await fetch(url.toString(), {
    headers: {
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip',
      'X-Subscription-Token': key,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Brave Search ${res.status}: ${body}`);
  }

  const data = await res.json() as {
    web?: { results?: { url: string; title: string; description: string }[] };
  };

  return (data.web?.results ?? []).map((item) => ({
    url: item.url,
    title: item.title,
    description: item.description ?? '',
  }));
}
