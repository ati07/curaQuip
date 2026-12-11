// Serper.dev — Google Search API wrapper
// 2,500 free queries/month. Requires SERPER_API_KEY env var.
// Supports up to 100 results per request (vs Google CSE's hard limit of 10).

export interface SearchResult {
  url: string;
  title: string;
  description: string;
}

export async function webSearch(query: string, count = 10): Promise<SearchResult[]> {
  const key = process.env.SERPER_API_KEY;
  if (!key) throw new Error('SERPER_API_KEY not set');

  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'X-API-KEY': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: query, num: Math.min(count, 100) }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Serper ${res.status}: ${body}`);
  }

  const data = await res.json() as {
    organic?: { link: string; title: string; snippet: string }[];
  };

  return (data.organic ?? []).map((item) => ({
    url: item.link,
    title: item.title,
    description: item.snippet ?? '',
  }));
}
