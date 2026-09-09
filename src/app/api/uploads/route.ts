import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { getSession } from '@/lib/auth';

// File writes require the Node.js runtime (not Edge).
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
// Allowed image MIME types → canonical file extension.
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const UPLOAD_SUBDIR = path.join('uploads', 'products');

/**
 * POST /api/uploads — accepts multipart/form-data with one or more `file`
 * fields, validates each image, writes it under public/uploads/products/, and
 * returns the public URL(s). Staff/admin only (also enforced by the proxy).
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== 'ADMIN' && session.role !== 'STAFF')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
  }

  const files = form.getAll('file').filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  const destDir = path.join(process.cwd(), 'public', UPLOAD_SUBDIR);
  await mkdir(destDir, { recursive: true });

  const uploaded: { url: string; name: string; size: number }[] = [];

  for (const file of files) {
    const ext = ALLOWED[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || 'unknown'}. Use JPG, PNG, WebP, GIF, or AVIF.` },
        { status: 400 }
      );
    }
    if (file.size === 0) {
      return NextResponse.json({ error: 'Empty file.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `"${file.name}" is too large. Maximum size is 5 MB.` },
        { status: 400 }
      );
    }

    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(destDir, filename), buffer);

    uploaded.push({
      url: `/${UPLOAD_SUBDIR.split(path.sep).join('/')}/${filename}`,
      name: file.name,
      size: file.size,
    });
  }

  return NextResponse.json({ files: uploaded }, { status: 201 });
}
