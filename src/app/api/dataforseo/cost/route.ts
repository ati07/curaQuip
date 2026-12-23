import { handle } from '@/lib/api-helpers';
import { dfsUserData } from '@/lib/seo/dataforseo';

export const dynamic = 'force-dynamic';

// Approximate per-call cost estimates (USD) based on DataForSEO pricing page
const COST_ESTIMATES: Record<string, { usd: number; label: string }> = {
  'ai-visibility':    { usd: 0.015, label: 'per AI model checked' },
  'ai-prompts':       { usd: 0.0025, label: 'per prompt' },
  'prompt-research':  { usd: 0.002, label: 'per keyword' },
  'backlinks':        { usd: 0.003, label: 'per 1k rows' },
  'link-comparison':  { usd: 0.003, label: 'per domain' },
};

export async function GET() {
  return handle(async () => {
    const account = await dfsUserData();
    return {
      balance:    account.balance,
      money_used: account.money_used,
      estimates:  COST_ESTIMATES,
    };
  });
}
