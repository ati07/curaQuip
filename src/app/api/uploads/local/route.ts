import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { getSession } from '@/lib/auth';
import {
  EXTENSION_FOR_CONTENT_TYPE,
  MAX_BYTES,
  contentTypeForFile,
  uploadCategoryFor,
} from '@/lib/media';

// File writes require the Node.js runtime (not Edge).
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UPLOAD_SUBDIR = path.join('uploads', 'products');

/**
 * POST /api/uploads/local — DEVELOPMENT ONLY. Accepts multipart/form-data with
 * one or more `file` fields, writes each under public/uploads/products/, and
 * returns typed media descriptors. In production the storefront uses Vercel
 * Blob (see /api/uploads) — this route refuses to run there because the
 * serverless filesystem is read-only and ephemeral. Staff/admin only.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Local uploads are disabled in production; use Vercel Blob.' },
      { status: 404 }
    );
  }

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

  const uploaded: {
    url: string;
    category: string;
    contentType: string;
    name: string;
    size: number;
  }[] = [];

  for (const file of files) {
    const contentType = contentTypeForFile(file);
    const category = uploadCategoryFor(contentType);
    if (!category) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || 'unknown'} (${file.name}).` },
        { status: 400 }
      );
    }
    if (file.size === 0) {
      return NextResponse.json({ error: `Empty file: ${file.name}.` }, { status: 400 });
    }
    if (file.size > MAX_BYTES[category]) {
      const limitMb = Math.round(MAX_BYTES[category] / (1024 * 1024));
      return NextResponse.json(
        { error: `"${file.name}" exceeds the ${limitMb} MB limit for ${category}s.` },
        { status: 400 }
      );
    }

    const ext = EXTENSION_FOR_CONTENT_TYPE[contentType] ?? 'bin';
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(destDir, filename), buffer);

    uploaded.push({
      url: `/${UPLOAD_SUBDIR.split(path.sep).join('/')}/${filename}`,
      category,
      contentType,
      name: file.name,
      size: file.size,
    });
  }

  return NextResponse.json({ files: uploaded }, { status: 201 });
}
