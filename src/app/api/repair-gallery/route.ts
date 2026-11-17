import { repairGalleryRepo } from '@/lib/repositories';
import { handle } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const brand = searchParams.get('brand');
    if (brand) return repairGalleryRepo.getByBrand(brand);
    return repairGalleryRepo.getAll();
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const { item, id } = await req.json();
    return repairGalleryRepo.save(item, id);
  });
}

export async function DELETE(req: Request) {
  return handle(async () => {
    const { id } = await req.json();
    await repairGalleryRepo.delete(id);
    return { success: true };
  });
}
