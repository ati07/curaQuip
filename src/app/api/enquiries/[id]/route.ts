import { enquiryRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const { status } = await req.json();
    const updated = await enquiryRepo.updateStatus(id, status);
    return updated ?? notFound('Enquiry not found');
  });
}
