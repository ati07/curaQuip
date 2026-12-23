import { handle } from '@/lib/api-helpers';
import { getSeoConfig } from '@/lib/seo/seo-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => Promise.resolve(getSeoConfig()));
}
