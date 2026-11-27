import { repairRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

// Generic partial update — also backs updateStatus and assignTechnician,
// which just send the relevant fields in the body.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const updated = await repairRepo.update(id, await req.json());
    return updated ?? notFound('Repair request not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await repairRepo.delete(id);
    return { deleted: true };
  });
}
