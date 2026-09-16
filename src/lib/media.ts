// Shared helpers for product media (images, video, 3D models).
// Media is stored inside the Product `data` JSON as a typed list; `images`
// (image-type entries only) is kept in sync for the many components that
// still read `product.images`.

import type { Product, ProductImage, ProductMedia, ProductMediaType } from '@/types';

/** Every category the upload routes accept: gallery media plus documents. */
export type UploadCategory = ProductMediaType | 'document';

/** Accepted upload content types → the media bucket they belong to. */
export const ACCEPTED_CONTENT_TYPES: Record<string, ProductMediaType> = {
  // images
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'image/avif': 'image',
  // video
  'video/mp4': 'video',
  'video/webm': 'video',
  'video/quicktime': 'video', // .mov
  // 3D models
  'model/gltf-binary': 'model', // .glb
  'model/gltf+json': 'model', // .gltf
  'model/vnd.usdz+zip': 'model', // .usdz
};

/** Accepted document content types (downloadable files shown on the product page). */
export const ACCEPTED_DOCUMENT_TYPES: Record<string, true> = {
  'application/pdf': true,
  'application/msword': true, // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': true, // .docx
  'application/vnd.ms-excel': true, // .xls
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': true, // .xlsx
  'application/vnd.ms-powerpoint': true, // .ppt
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': true, // .pptx
  'text/plain': true, // .txt
  'text/csv': true, // .csv
  'application/zip': true, // .zip
};

/** Content type → canonical file extension, for naming files on local disk. */
export const EXTENSION_FOR_CONTENT_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'model/gltf-binary': 'glb',
  'model/gltf+json': 'gltf',
  'model/vnd.usdz+zip': 'usdz',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/zip': 'zip',
};

/** Per-category upload size caps (bytes). The route also enforces a hard ceiling. */
export const MAX_BYTES: Record<UploadCategory, number> = {
  image: 5 * 1024 * 1024, // 5 MB
  video: 100 * 1024 * 1024, // 100 MB
  model: 50 * 1024 * 1024, // 50 MB
  document: 25 * 1024 * 1024, // 25 MB
};

/** Absolute ceiling passed to Blob's handleUpload (largest of the caps). */
export const HARD_MAX_BYTES = 200 * 1024 * 1024;

/** All content types the upload routes accept (media + documents). */
export const ALLOWED_CONTENT_TYPES = [
  ...Object.keys(ACCEPTED_CONTENT_TYPES),
  ...Object.keys(ACCEPTED_DOCUMENT_TYPES),
];

/** File extension → content type, for files browsers report as empty type
 *  (common for .glb / .usdz / office docs). Used to set an explicit contentType. */
const EXT_CONTENT_TYPE: Record<string, string> = {
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  usdz: 'model/vnd.usdz+zip',
  mov: 'video/quicktime',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
  zip: 'application/zip',
};

/** Best-effort content type for a File, falling back to its extension. */
export function contentTypeForFile(file: File): string {
  if (file.type && (ACCEPTED_CONTENT_TYPES[file.type] || ACCEPTED_DOCUMENT_TYPES[file.type])) {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXT_CONTENT_TYPE[ext] ?? file.type ?? 'application/octet-stream';
}

/** Media bucket for a content type, or null if it isn't gallery media. */
export function mediaTypeFor(contentType: string): ProductMediaType | null {
  return ACCEPTED_CONTENT_TYPES[contentType] ?? null;
}

/** Upload category for a content type (media bucket or 'document'), or null. */
export function uploadCategoryFor(contentType: string): UploadCategory | null {
  if (ACCEPTED_CONTENT_TYPES[contentType]) return ACCEPTED_CONTENT_TYPES[contentType];
  if (ACCEPTED_DOCUMENT_TYPES[contentType]) return 'document';
  return null;
}

/**
 * The media list to render for a product: prefer the typed `media` list, and
 * fall back to deriving it from legacy `images` for products saved before
 * media support existed.
 */
export function getProductMedia(product: Pick<Product, 'images' | 'media'>): ProductMedia[] {
  if (product.media && product.media.length > 0) return product.media;
  return (product.images ?? []).map((img, i) => ({
    id: img.id,
    url: img.url,
    type: 'image' as const,
    name: img.alt,
    alt: img.alt,
    isPrimary: img.isPrimary,
    sortOrder: img.sortOrder ?? i,
  }));
}

/**
 * Derive the legacy `images` array from a media list (image entries only), so
 * cards, cart, wishlist and structured data keep working unchanged. The primary
 * image is the primary media item when it's an image, else the first image.
 */
export function imagesFromMedia(media: ProductMedia[]): ProductImage[] {
  const images = media.filter((m) => m.type === 'image');
  const primaryIsImage = media.find((m) => m.isPrimary)?.type === 'image';
  return images.map((m, i) => ({
    id: m.id,
    url: m.url,
    alt: m.alt || m.name,
    isPrimary: primaryIsImage ? m.isPrimary : i === 0,
    sortOrder: m.sortOrder ?? i,
  }));
}
