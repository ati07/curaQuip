// Client-side upload helper shared by the admin forms (products, categories).
// Uploads follow the same split as the rest of the app: development writes to
// local disk via /api/uploads/local (keeps the Blob quota clean and avoids the
// read-only serverless FS); production uploads bytes straight to Vercel Blob
// from the browser via the client SDK (bypasses the 4.5 MB serverless limit).

import { upload } from '@vercel/blob/client';
import { contentTypeForFile, uploadCategoryFor, type UploadCategory } from '@/lib/media';

export type UploadedFile = {
  url: string;
  category: UploadCategory;
  contentType: string;
  name: string;
  size: number;
};

// Production: browser uploads bytes straight to Vercel Blob; our route only
// signs the client token.
async function uploadToBlob(files: File[]): Promise<UploadedFile[]> {
  const out: UploadedFile[] = [];
  for (const file of files) {
    const contentType = contentTypeForFile(file);
    const blob = await upload(file.name, file, {
      access: 'public',
      handleUploadUrl: '/api/uploads',
      contentType,
    });
    out.push({
      url: blob.url,
      category: uploadCategoryFor(contentType)!,
      contentType,
      name: file.name,
      size: file.size,
    });
  }
  return out;
}

// Development: POST the files to the server route, which writes them to
// public/uploads/products/ and returns local URLs.
async function uploadToLocalDisk(files: File[]): Promise<UploadedFile[]> {
  const body = new FormData();
  files.forEach((f) => body.append('file', f));
  const res = await fetch('/api/uploads/local', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data.files as UploadedFile[];
}

/** Upload files to the active store (dev → local disk, prod → Vercel Blob). */
export async function uploadFilesToStore(files: File[]): Promise<UploadedFile[]> {
  return process.env.NODE_ENV === 'development'
    ? uploadToLocalDisk(files)
    : uploadToBlob(files);
}
