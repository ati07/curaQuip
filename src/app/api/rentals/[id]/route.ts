import { rentalRepo } from '@/lib/repositories';
import { handle, notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

// Handles both status updates ({ status }) and extensions ({ extendMonths }).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const body = await req.json();
    const updated =
      typeof body.extendMonths === 'number'
        ? await rentalRepo.extendRental(id, body.extendMonths)
        : body._generalUpdate
        ? await rentalRepo.update(id, body.updates)
        : await rentalRepo.updateStatus(id, body.status);
    return updated ?? notFound('Rental not found');
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await rentalRepo.delete(id);
    return { deleted: true };
  });
}
