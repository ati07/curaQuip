import { prisma } from '@/lib/prisma';

const DFS_BASE = 'https://api.dataforseo.com/v3';

export function basicAuth(): string {
  const login    = process.env.DATAFORSEO_LOGIN ?? '';
  const password = process.env.DATAFORSEO_PASSWORD ?? '';
  if (!login || !password) throw new Error('DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD are not set');
  return 'Basic ' + Buffer.from(`${login}:${password}`).toString('base64');
}

export interface DfsResponse<T = unknown> {
  status_code: number;
  status_message: string;
  tasks?: Array<{
    id: string;
    status_code: number;
    status_message: string;
    result?: T[];
    cost?: number;
  }>;
}

/** POST to DataForSEO, log cost, throw on API-level error. */
export async function dfsPost<T = unknown>(
  endpoint: string,
  payload: object[],
): Promise<DfsResponse<T>> {
  const url = `${DFS_BASE}/${endpoint}`;
  const res  = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: basicAuth() },
    body: JSON.stringify(payload),
  });

  const json: DfsResponse<T> = await res.json();
  const cost = json.tasks?.reduce((s, t) => s + (t.cost ?? 0), 0) ?? 0;
  const ok   = res.ok && json.status_code === 20000;

  // Fire-and-forget cost log — never blocks the caller
  prisma.seoApiCostLog.create({
    data: {
      endpoint,
      params: payload as never,
      costUsd: cost,
      status:  ok ? 'ok' : 'error',
      message: ok ? undefined : `HTTP ${res.status}: ${json.status_message}`,
    },
  }).catch(() => {});

  if (!ok) throw new Error(`DataForSEO ${endpoint}: ${json.status_message} (${json.status_code})`);
  return json;
}

/** GET from DataForSEO (for task results polling). */
export async function dfsGet<T = unknown>(endpoint: string): Promise<DfsResponse<T>> {
  const url = `${DFS_BASE}/${endpoint}`;
  const res  = await fetch(url, {
    headers: { Authorization: basicAuth() },
  });
  const json: DfsResponse<T> = await res.json();
  if (!res.ok || json.status_code !== 20000) {
    throw new Error(`DataForSEO GET ${endpoint}: ${json.status_message}`);
  }
  return json;
}

/** Fetch account balance from DataForSEO. */
export async function dfsUserData(): Promise<{ balance: number; money_used: number }> {
  const res  = await fetch(`${DFS_BASE}/appendix/user_data`, {
    headers: { Authorization: basicAuth() },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`DataForSEO user_data: HTTP ${res.status}`);

  const r     = json.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
  const money = r?.money as Record<string, unknown> | undefined;
  return {
    balance:    Number(money?.balance ?? 0),
    money_used: Number(money?.total   ?? 0) - Number(money?.balance ?? 0),
  };
}
