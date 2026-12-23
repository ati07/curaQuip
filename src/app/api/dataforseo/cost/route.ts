import { handle } from '@/lib/api-helpers';
import { basicAuth } from '@/lib/seo/dataforseo';

export const dynamic = 'force-dynamic';

const COST_ESTIMATES: Record<string, { usd: number; label: string }> = {
  'ai-visibility':   { usd: 0.015,  label: 'per AI model checked' },
  'ai-prompts':      { usd: 0.0025, label: 'per prompt' },
  'prompt-research': { usd: 0.002,  label: 'per keyword' },
  'backlinks':       { usd: 0.003,  label: 'per 1k rows' },
  'link-comparison': { usd: 0.003,  label: 'per domain' },
};

export async function GET() {
  return handle(async () => {
    const res  = await fetch('https://api.dataforseo.com/v3/appendix/user_data', {
      headers: { Authorization: basicAuth() },
    });
    const json = await res.json();

    const r     = json.tasks?.[0]?.result?.[0] as Record<string, unknown> | undefined;
    const money = r?.money as Record<string, unknown> | undefined;

    return {
      balance:    Number(money?.balance ?? 0),
      money_used: Number(money?.total   ?? 0) - Number(money?.balance ?? 0),
      estimates:  COST_ESTIMATES,
    };
  });
}
