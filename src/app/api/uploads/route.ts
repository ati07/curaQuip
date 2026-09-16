import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { getSession } from '@/lib/auth';
import { ALLOWED_CONTENT_TYPES, HARD_MAX_BYTES } from '@/lib/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/uploads — issues short-lived tokens for Vercel Blob **client
 * uploads**. The browser uploads the file bytes directly to Blob storage
 * (bypassing this serverless function, so there's no 4.5 MB body limit and
 * large video / 3D models work). This handler only authorizes the upload and
 * constrains content type and size. Staff/admin only.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await getSession();
        if (!session || (session.role !== 'ADMIN' && session.role !== 'STAFF')) {
          throw new Error('Unauthorized');
        }
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: HARD_MAX_BYTES,
          addRandomSuffix: true,
        };
      },
      // Fires on Blob's servers after the upload completes. No-op for now —
      // the client returns the blob URL, which the form persists on the product.
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed.';
    // Unauthorized surfaces as 401; everything else is a bad request.
    const status = message === 'Unauthorized' ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
