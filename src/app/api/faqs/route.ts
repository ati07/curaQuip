import { faqRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => faqRepo.getAll());
}

// Create or update: body = { faq, id? } (mirrors CMSService.saveFAQ).
export async function POST(req: Request) {
  return handle(async () => {
    const { faq, id } = await req.json();
    return faqRepo.save(faq, id);
  });
}
