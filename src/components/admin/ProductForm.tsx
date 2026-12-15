'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Save, X, Plus, ArrowLeft, Loader2, Trash2, Star, UploadCloud, Play, Box, FileText } from 'lucide-react';
import type {
  Product,
  Category,
  ProductType,
  ProductStatus,
  ProductMedia,
  ProductMediaType,
  ProductDocument,
  ProductSpecification,
  ProductFAQ,
  Review,
} from '@/types';
import { ProductService, CategoryService } from '@/services';
import { useToast } from '@/context/ToastContext';
import {
  ACCEPTED_CONTENT_TYPES,
  ACCEPTED_DOCUMENT_TYPES,
  MAX_BYTES,
  contentTypeForFile,
  getProductMedia,
  imagesFromMedia,
  mediaTypeFor,
  uploadCategoryFor,
} from '@/lib/media';
import { uploadFilesToStore, type UploadedFile } from '@/lib/upload-client';

/** Human-readable file size, e.g. "2.4 MB". */
function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

type FormState = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

function emptyProduct(): FormState {
  return {
    name: '',
    slug: '',
    sku: `CQ-${Math.floor(1000 + Math.random() * 9000)}`,
    categoryId: '',
    subCategory: '',
    brand: '',
    type: 'both',
    status: 'draft',
    images: [],
    media: [],
    documents: [],
    shortDescription: '',
    description: '',
    features: [],
    usageInstructions: '',
    safetyInformation: '',
    purchase: { enabled: true, mrp: 0, salePrice: 0 },
    rental: {
      enabled: true,
      daily: 0,
      weekly: 0,
      monthly: 0,
      threeMonths: 0,
      sixMonths: 0,
      yearly: 0,
      securityDeposit: 0,
      minimumPeriodDays: 7,
    },
    inventory: { quantity: 0, reserved: 0, lowStockThreshold: 2, trackInventory: true },
    specifications: [],
    delivery: { available: true, fee: 0, estimatedDays: '2-4 days', serviceableLocations: [] },
    warranty: '1 Year Warranty',
    rating: 0,
    reviewsCount: 0,
    reviews: [],
    featured: false,
    bestSeller: false,
    noIndex: false,
    faqs: [],
    seo: { metaTitle: '', metaDescription: '' },
  };
}

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

interface ProductFormProps {
  productId?: string;
}

export default function ProductForm({ productId }: ProductFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = Boolean(productId);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<FormState>(emptyProduct());

  const [newSpec, setNewSpec] = useState({ name: '', value: '' });
  const [newFeature, setNewFeature] = useState('');
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [newReview, setNewReview] = useState({ name: '', location: '', rating: 5, date: new Date().toISOString().split('T')[0], comment: '', verified: true });
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docDragActive, setDocDragActive] = useState(false);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const cats = await CategoryService.getAll();
      setCategories(cats);
      if (productId) {
        const existing = await ProductService.getById(productId);
        if (existing) {
          const { ...rest } = existing;
          // Older products only have `images`; derive the typed media list.
          setForm({ ...rest, media: getProductMedia(existing) });
          setSlugTouched(true);
        } else {
          setNotFound(true);
        }
      } else {
        setForm((f) => ({ ...f, categoryId: cats[0]?.id ?? '' }));
      }
      setLoading(false);
    }
    load();
  }, [productId]);

  // keep slug in sync with name until the user edits slug manually
  useEffect(() => {
    if (!slugTouched && form.name) {
      setForm((f) => ({ ...f, slug: slugify(f.name) }));
    }
  }, [form.name, slugTouched]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const media = useMemo(() => form.media ?? [], [form.media]);
  const primaryMediaId = useMemo(
    () => media.find((m) => m.isPrimary)?.id ?? media[0]?.id,
    [media]
  );
  const documents = useMemo(() => form.documents ?? [], [form.documents]);

  const addSpec = () => {
    if (!newSpec.name.trim() || !newSpec.value.trim()) return;
    const spec: ProductSpecification = {
      id: `spec-${Date.now()}`,
      name: newSpec.name.trim(),
      value: newSpec.value.trim(),
    };
    set('specifications', [...form.specifications, spec]);
    setNewSpec({ name: '', value: '' });
  };

  const addFeature = () => {
    if (!newFeature.trim()) return;
    set('features', [...form.features, newFeature.trim()]);
    setNewFeature('');
  };

  // Append newly-added media, marking the first-ever item primary.
  const appendMedia = (items: { url: string; type: ProductMediaType; name: string }[]) => {
    setForm((f) => {
      const existing = f.media ?? [];
      const startOrder = existing.length;
      const additions: ProductMedia[] = items.map((item, idx) => ({
        id: `media-${Date.now()}-${idx}`,
        url: item.url,
        type: item.type,
        name: item.name,
        alt: f.name || item.name,
        isPrimary: existing.length === 0 && idx === 0,
        sortOrder: startOrder + idx,
      }));
      return { ...f, media: [...existing, ...additions] };
    });
  };

  const addMediaUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    // Guess the type from the file extension in the URL; default to image.
    const ext = url.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
    const type: ProductMediaType =
      ['mp4', 'webm', 'mov'].includes(ext) ? 'video'
      : ['glb', 'gltf', 'usdz'].includes(ext) ? 'model'
      : 'image';
    appendMedia([{ url, type, name: url.split('/').pop() || 'media' }]);
    setNewImageUrl('');
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    // Validate type + size up front so we never send a doomed upload.
    const valid: File[] = [];
    for (const file of files) {
      const contentType = contentTypeForFile(file);
      const type = mediaTypeFor(contentType);
      if (!type) {
        showToast(`Unsupported file: ${file.name}`, 'error');
        continue;
      }
      if (file.size > MAX_BYTES[type]) {
        const limitMb = Math.round(MAX_BYTES[type] / (1024 * 1024));
        showToast(`"${file.name}" exceeds the ${limitMb} MB limit for ${type}s`, 'error');
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) return;

    setUploading(true);
    try {
      const uploaded = await uploadFilesToStore(valid);
      appendMedia(
        uploaded.map((u) => ({ url: u.url, type: u.category as ProductMediaType, name: u.name }))
      );
      showToast(`${uploaded.length} file${uploaded.length > 1 ? 's' : ''} uploaded`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const setPrimaryMedia = (id: string) =>
    set('media', media.map((m) => ({ ...m, isPrimary: m.id === id })));

  const removeMedia = (id: string) => {
    const remaining = media.filter((m) => m.id !== id);
    if (remaining.length && !remaining.some((m) => m.isPrimary)) remaining[0].isPrimary = true;
    set('media', remaining);
  };

  // Append newly-uploaded documents to the list.
  const appendDocuments = (items: UploadedFile[]) => {
    setForm((f) => {
      const existing = f.documents ?? [];
      const startOrder = existing.length;
      const additions: ProductDocument[] = items.map((item, idx) => ({
        id: `doc-${Date.now()}-${idx}`,
        url: item.url,
        name: item.name,
        contentType: item.contentType,
        size: item.size,
        sortOrder: startOrder + idx,
      }));
      return { ...f, documents: [...existing, ...additions] };
    });
  };

  const removeDocument = (id: string) =>
    set('documents', documents.filter((d) => d.id !== id));

  const uploadDocuments = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    const valid: File[] = [];
    for (const file of files) {
      const contentType = contentTypeForFile(file);
      if (uploadCategoryFor(contentType) !== 'document') {
        showToast(`Not a supported document: ${file.name}`, 'error');
        continue;
      }
      if (file.size > MAX_BYTES.document) {
        const limitMb = Math.round(MAX_BYTES.document / (1024 * 1024));
        showToast(`"${file.name}" exceeds the ${limitMb} MB document limit`, 'error');
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) return;

    setUploadingDoc(true);
    try {
      const uploaded = await uploadFilesToStore(valid);
      appendDocuments(uploaded);
      showToast(`${uploaded.length} document${uploaded.length > 1 ? 's' : ''} uploaded`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please try again.', 'error');
    } finally {
      setUploadingDoc(false);
      if (docInputRef.current) docInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.brand.trim() || !form.sku.trim()) {
      showToast('Name, brand and SKU are required', 'error');
      return;
    }
    if (!form.categoryId) {
      showToast('Please select a category', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        // media is the source of truth; keep `images` in sync (image entries
        // only) so cards, cart, wishlist and SEO data keep working.
        media,
        images: imagesFromMedia(media),
        slug: form.slug.trim() || slugify(form.name),
        seo: {
          ...form.seo,
          metaTitle: form.seo.metaTitle.trim() || form.name,
          metaDescription: form.seo.metaDescription.trim() || form.shortDescription,
        },
      };
      if (isEdit && productId) {
        await ProductService.update(productId, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await ProductService.create(payload);
        showToast('Product created successfully', 'success');
      }
      router.push('/admin/products');
    } catch (err) {
      console.error(err);
      showToast('Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="text-center py-24">
        <p className="text-slate-400">Product not found.</p>
        <button
          onClick={() => router.push('/admin/products')}
          className="mt-4 text-teal-400 font-bold text-sm hover:underline"
        >
          Back to products
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/products')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              {isEdit ? 'Edit Equipment' : 'Add New Equipment'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure specifications, pricing, rental tiers, media, and SEO.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => router.push('/admin/products')}
            className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </div>

      {/* Basic info */}
      <Section title="Basic Information">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>Equipment Name *</label>
            <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Brand *</label>
            <input className={inputCls} value={form.brand} onChange={(e) => set('brand', e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>SKU *</label>
            <input
              className={`${inputCls} font-mono`}
              value={form.sku}
              onChange={(e) => set('sku', e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Slug</label>
            <input
              className={`${inputCls} font-mono`}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', slugify(e.target.value));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Warranty</label>
            <input className={inputCls} value={form.warranty} onChange={(e) => set('warranty', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Category *</label>
            <select
              className={inputCls}
              value={form.categoryId}
              onChange={(e) => set('categoryId', e.target.value)}
            >
              <option value="">Select category…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Subcategory</label>
            <input
              className={inputCls}
              value={form.subCategory ?? ''}
              onChange={(e) => set('subCategory', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Product Type</label>
            <select
              className={inputCls}
              value={form.type}
              onChange={(e) => set('type', e.target.value as ProductType)}
            >
              <option value="both">Purchase &amp; Rental</option>
              <option value="purchase_only">Purchase Only</option>
              <option value="rental_only">Rental Only</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => set('status', e.target.value as ProductStatus)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={!!form.featured}
              onChange={(e) => set('featured', e.target.checked)}
              className="accent-teal-500 w-4 h-4"
            />
            Featured on homepage
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={!!form.bestSeller}
              onChange={(e) => set('bestSeller', e.target.checked)}
              className="accent-teal-500 w-4 h-4"
            />
            Mark as best seller
          </label>
        </div>
      </Section>

      {/* Descriptions */}
      <Section title="Descriptions">
        <div>
          <label className={labelCls}>Short Description</label>
          <input
            className={inputCls}
            value={form.shortDescription}
            onChange={(e) => set('shortDescription', e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls}>Full Description</label>
          <textarea
            rows={4}
            className={inputCls}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Usage Instructions</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.usageInstructions ?? ''}
              onChange={(e) => set('usageInstructions', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Safety Information</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.safetyInformation ?? ''}
              onChange={(e) => set('safetyInformation', e.target.value)}
            />
          </div>
        </div>
      </Section>

      {/* Media */}
      <Section title="Media">
        {media.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {media.map((m) => (
              <div
                key={m.id}
                className={`relative rounded-xl overflow-hidden border ${
                  m.id === primaryMediaId ? 'border-teal-500' : 'border-slate-800'
                }`}
              >
                <div className="relative aspect-4/3 bg-slate-800">
                  {m.type === 'image' ? (
                    <Image src={m.url} alt={m.alt} fill className="object-cover" referrerPolicy="no-referrer" />
                  ) : m.type === 'video' ? (
                    <video src={m.url} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload="metadata" />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-300">
                      <Box className="w-7 h-7 text-teal-400" />
                      <span className="text-[10px] font-semibold uppercase">3D Model</span>
                    </div>
                  )}
                  {/* Type badge for non-image media */}
                  {m.type !== 'image' && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                      {m.type === 'video' ? <Play className="w-3 h-3" /> : <Box className="w-3 h-3" />}
                      {m.type === 'video' ? 'Video' : '3D'}
                    </span>
                  )}
                  {/* Alt text warning badge */}
                  {m.type === 'image' && !m.alt && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                      No alt text
                    </span>
                  )}
                </div>
                <div className="absolute top-1.5 right-1.5 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPrimaryMedia(m.id)}
                    title="Set as primary"
                    className={`p-1 rounded-md ${
                      m.id === primaryMediaId ? 'bg-teal-500 text-slate-950' : 'bg-slate-950/80 text-slate-300'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMedia(m.id)}
                    className="p-1 rounded-md bg-slate-950/80 text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* Drag & drop / click-to-upload dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
          }}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-2xl border-2 border-dashed cursor-pointer transition-colors text-center ${
            dragActive
              ? 'border-teal-500 bg-teal-500/10'
              : 'border-slate-700 hover:border-slate-600 bg-slate-900/40'
          }`}
        >
          {uploading ? (
            <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6 text-teal-400" />
          )}
          <div className="text-xs font-semibold text-slate-200">
            {uploading ? 'Uploading…' : 'Drag & drop images, video or 3D models here, or click to browse'}
          </div>
          <div className="text-[11px] text-slate-500">
            Images (JPG/PNG/WebP/GIF/AVIF) ≤ 5 MB · Video (MP4/WebM/MOV) ≤ 100 MB · 3D (GLB/GLTF/USDZ) ≤ 50 MB
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={Object.keys(ACCEPTED_CONTENT_TYPES).join(',') + ',.glb,.gltf,.usdz,.mov'}
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) uploadFiles(e.target.files);
            }}
          />
        </div>

        {/* Optional: attach externally hosted media by URL */}
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="…or paste a media URL (image, video or .glb)"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addMediaUrl();
              }
            }}
          />
          <button
            type="button"
            onClick={addMediaUrl}
            className="px-3 py-2 rounded-xl border border-slate-700 text-slate-200 font-bold text-xs whitespace-nowrap hover:bg-slate-800"
          >
            Add URL
          </button>
        </div>
      </Section>

      {/* Documents */}
      <Section title="Documents">
        <p className="text-[11px] text-slate-500 -mt-1">
          Brochures, spec sheets, user manuals or warranty cards. These appear on the product
          page for customers to view and download.
        </p>
        {documents.length > 0 && (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900 border border-slate-800"
              >
                <FileText className="w-5 h-5 text-teal-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-xs font-semibold text-slate-200 hover:text-teal-400"
                    title={doc.name}
                  >
                    {doc.name}
                  </a>
                  {doc.size ? (
                    <span className="text-[10px] text-slate-500">{formatBytes(doc.size)}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => removeDocument(doc.id)}
                  className="p-1 rounded-md bg-slate-950/80 text-rose-400 shrink-0"
                  title="Remove document"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {/* Drag & drop / click-to-upload dropzone for documents */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDocDragActive(true);
          }}
          onDragLeave={() => setDocDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDocDragActive(false);
            if (e.dataTransfer.files?.length) uploadDocuments(e.dataTransfer.files);
          }}
          onClick={() => !uploadingDoc && docInputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-2xl border-2 border-dashed cursor-pointer transition-colors text-center ${
            docDragActive
              ? 'border-teal-500 bg-teal-500/10'
              : 'border-slate-700 hover:border-slate-600 bg-slate-900/40'
          }`}
        >
          {uploadingDoc ? (
            <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6 text-teal-400" />
          )}
          <div className="text-xs font-semibold text-slate-200">
            {uploadingDoc ? 'Uploading…' : 'Drag & drop documents here, or click to browse'}
          </div>
          <div className="text-[11px] text-slate-500">
            PDF, Word, Excel, PowerPoint, TXT, CSV or ZIP ≤ 25 MB
          </div>
          <input
            ref={docInputRef}
            type="file"
            accept={
              Object.keys(ACCEPTED_DOCUMENT_TYPES).join(',') +
              ',.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip'
            }
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) uploadDocuments(e.target.files);
            }}
          />
        </div>
      </Section>

      {/* Purchase pricing */}
      <Section title="Purchase Pricing">
        <label className="flex items-center gap-2 text-xs text-slate-300 mb-2">
          <input
            type="checkbox"
            checked={form.purchase.enabled}
            onChange={(e) => set('purchase', { ...form.purchase, enabled: e.target.checked })}
            className="accent-teal-500 w-4 h-4"
          />
          Available for purchase
        </label>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="MRP (₹)"
            value={form.purchase.mrp}
            onChange={(v) => set('purchase', { ...form.purchase, mrp: v })}
          />
          <NumberField
            label="Buy Price (₹)"
            value={form.purchase.salePrice}
            onChange={(v) => set('purchase', { ...form.purchase, salePrice: v })}
          />
        </div>
      </Section>

      {/* Rental pricing */}
      <Section title="Rental Tiers">
        <label className="flex items-center gap-2 text-xs text-slate-300 mb-2">
          <input
            type="checkbox"
            checked={form.rental.enabled}
            onChange={(e) => set('rental', { ...form.rental, enabled: e.target.checked })}
            className="accent-teal-500 w-4 h-4"
          />
          Available for rental
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <NumberField label="Daily (₹)" value={form.rental.daily ?? 0} onChange={(v) => set('rental', { ...form.rental, daily: v })} />
          <NumberField label="Weekly (₹)" value={form.rental.weekly ?? 0} onChange={(v) => set('rental', { ...form.rental, weekly: v })} />
          <NumberField label="Monthly (₹)" value={form.rental.monthly ?? 0} onChange={(v) => set('rental', { ...form.rental, monthly: v })} />
          <NumberField label="3 Months (₹)" value={form.rental.threeMonths ?? 0} onChange={(v) => set('rental', { ...form.rental, threeMonths: v })} />
          <NumberField label="6 Months (₹)" value={form.rental.sixMonths ?? 0} onChange={(v) => set('rental', { ...form.rental, sixMonths: v })} />
          <NumberField label="Yearly (₹)" value={form.rental.yearly ?? 0} onChange={(v) => set('rental', { ...form.rental, yearly: v })} />
          <NumberField label="Security Deposit (₹)" value={form.rental.securityDeposit ?? 0} onChange={(v) => set('rental', { ...form.rental, securityDeposit: v })} />
          <NumberField label="Min. Period (days)" value={form.rental.minimumPeriodDays ?? 0} onChange={(v) => set('rental', { ...form.rental, minimumPeriodDays: v })} />
        </div>
      </Section>

      {/* Inventory + delivery */}
      <Section title="Inventory & Delivery">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <NumberField label="Quantity" value={form.inventory.quantity} onChange={(v) => set('inventory', { ...form.inventory, quantity: v })} />
          <NumberField label="Reserved" value={form.inventory.reserved} onChange={(v) => set('inventory', { ...form.inventory, reserved: v })} />
          <NumberField label="Low Stock Alert" value={form.inventory.lowStockThreshold} onChange={(v) => set('inventory', { ...form.inventory, lowStockThreshold: v })} />
          <NumberField label="Delivery Fee (₹)" value={form.delivery.fee} onChange={(v) => set('delivery', { ...form.delivery, fee: v })} />
        </div>
        <div>
          <label className={labelCls}>Estimated Delivery</label>
          <input
            className={inputCls}
            value={form.delivery.estimatedDays}
            onChange={(e) => set('delivery', { ...form.delivery, estimatedDays: e.target.value })}
          />
        </div>
      </Section>

      {/* Specifications */}
      <Section title="Technical Specifications">
        {form.specifications.length > 0 && (
          <div className="space-y-2">
            {form.specifications.map((spec) => (
              <div key={spec.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900 text-xs">
                <span className="text-slate-300">
                  <span className="font-semibold">{spec.name}:</span> {spec.value}
                </span>
                <button
                  type="button"
                  onClick={() => set('specifications', form.specifications.filter((s) => s.id !== spec.id))}
                  className="text-rose-400 hover:text-rose-300 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="Spec name"
            value={newSpec.name}
            onChange={(e) => setNewSpec({ ...newSpec, name: e.target.value })}
          />
          <input
            className={inputCls}
            placeholder="Value"
            value={newSpec.value}
            onChange={(e) => setNewSpec({ ...newSpec, value: e.target.value })}
          />
          <button
            type="button"
            onClick={addSpec}
            className="px-3 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </Section>

      {/* Features */}
      <Section title="Key Features">
        {form.features.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {form.features.map((f, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-slate-200 text-xs"
              >
                {f}
                <button
                  type="button"
                  onClick={() => set('features', form.features.filter((_, idx) => idx !== i))}
                  className="text-rose-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="Add a feature"
            value={newFeature}
            onChange={(e) => setNewFeature(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addFeature();
              }
            }}
          />
          <button
            type="button"
            onClick={addFeature}
            className="px-3 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs whitespace-nowrap"
          >
            Add
          </button>
        </div>
      </Section>

      {/* SEO */}
      <Section title="SEO">
        <div>
          <label className={labelCls}>Meta Title <span className="text-slate-500 font-normal">(leave blank to auto-generate)</span></label>
          <input
            className={inputCls}
            value={form.seo.metaTitle}
            onChange={(e) => set('seo', { ...form.seo, metaTitle: e.target.value })}
            placeholder="e.g. Buy ResMed AirSense 10 | ₹55,000 | Zimedcare"
          />
          {form.seo.metaTitle && (
            <p className={`text-[10px] mt-1 ${form.seo.metaTitle.length > 65 ? 'text-amber-400' : 'text-slate-500'}`}>
              {form.seo.metaTitle.length}/65 chars {form.seo.metaTitle.length > 65 ? '— may be truncated in search results' : ''}
            </p>
          )}
        </div>
        <div>
          <label className={labelCls}>Meta Description <span className="text-slate-500 font-normal">(leave blank to auto-generate)</span></label>
          <textarea
            rows={2}
            className={inputCls}
            value={form.seo.metaDescription}
            onChange={(e) => set('seo', { ...form.seo, metaDescription: e.target.value })}
            placeholder="e.g. The ResMed AirSense 10 is an auto-adjusting CPAP with integrated humidifier…"
          />
          {form.seo.metaDescription && (
            <p className={`text-[10px] mt-1 ${form.seo.metaDescription.length > 160 ? 'text-amber-400' : 'text-slate-500'}`}>
              {form.seo.metaDescription.length}/160 chars {form.seo.metaDescription.length > 160 ? '— may be truncated' : ''}
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={form.noIndex ?? false}
            onChange={(e) => set('noIndex', e.target.checked)}
            className="accent-teal-500 w-4 h-4"
          />
          <span>No-index this product <span className="text-slate-500">(hide from Google — use for draft/thin/duplicate pages)</span></span>
        </label>
      </Section>

      {/* Product FAQs */}
      <Section title="Product FAQs (AEO)">
        <p className="text-[11px] text-slate-400">FAQs appear in Google AI Overviews and rich results. Add 3–5 high-intent Q&amp;As.</p>
        {(form.faqs ?? []).length > 0 && (
          <div className="space-y-2">
            {(form.faqs ?? []).map((faq) => (
              <div key={faq.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-white leading-snug">{faq.question}</p>
                  <button
                    type="button"
                    onClick={() => set('faqs', (form.faqs ?? []).filter((f) => f.id !== faq.id))}
                    className="shrink-0 p-1 rounded text-rose-400 hover:bg-slate-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <input
            className={inputCls}
            value={newFaq.question}
            onChange={(e) => setNewFaq((f) => ({ ...f, question: e.target.value }))}
            placeholder="Question (e.g. How often should I clean this device?)"
          />
          <textarea
            rows={2}
            className={inputCls}
            value={newFaq.answer}
            onChange={(e) => setNewFaq((f) => ({ ...f, answer: e.target.value }))}
            placeholder="Answer (2–3 sentences, factual and specific)"
          />
          <button
            type="button"
            onClick={() => {
              if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
              const faq: ProductFAQ = { id: `faq-${Date.now()}`, question: newFaq.question.trim(), answer: newFaq.answer.trim() };
              set('faqs', [...(form.faqs ?? []), faq]);
              setNewFaq({ question: '', answer: '' });
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-400 font-bold text-xs"
          >
            + Add FAQ
          </button>
        </div>
      </Section>

      {/* Ratings & Reviews — feeds aggregateRating in product JSON-LD for star snippets */}
      <Section title="Ratings & Reviews (Star Snippet)">
        <p className="text-[11px] text-slate-400">Add real customer reviews (from WhatsApp, calls, or in-person feedback). These populate the <code className="text-teal-400">aggregateRating</code> schema that Google uses to show ★ stars in search results.</p>

        {/* Summary bar */}
        {form.reviews.length > 0 && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-3xl font-black text-white">{form.rating.toFixed(1)}</div>
            <div>
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} className={`w-3.5 h-3.5 ${s <= Math.round(form.rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-700 fill-slate-700'}`} />
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">{form.reviews.length} review{form.reviews.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
        )}

        {/* Existing reviews */}
        {form.reviews.length > 0 && (
          <div className="space-y-2">
            {form.reviews.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-white">{r.userName || r.author || 'Anonymous'}</span>
                      {(r.userLocation) && <span className="text-[11px] text-slate-500">· {r.userLocation}</span>}
                      {(r.verifiedBuyer || r.verifiedPurchase) && <span className="text-[10px] font-bold text-teal-400 bg-teal-900/40 px-1.5 py-0.5 rounded-full">Verified</span>}
                      <span className="text-[11px] text-slate-500">{r.date}</span>
                    </div>
                    <div className="flex gap-0.5 mt-1">
                      {[1,2,3,4,5].map((s) => (
                        <Star key={s} className={`w-3 h-3 ${s <= r.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-700 fill-slate-700'}`} />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = form.reviews.filter((x) => x.id !== r.id);
                      const avg = updated.length > 0 ? updated.reduce((s, x) => s + x.rating, 0) / updated.length : 0;
                      set('reviews', updated);
                      set('rating', Math.round(avg * 10) / 10);
                      set('reviewsCount', updated.length);
                    }}
                    className="shrink-0 p-1 rounded text-rose-400 hover:bg-slate-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add review form */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="grid grid-cols-2 gap-2">
            <input
              className={inputCls}
              value={newReview.name}
              onChange={(e) => setNewReview((r) => ({ ...r, name: e.target.value }))}
              placeholder="Reviewer name (e.g. Priya S.)"
            />
            <input
              className={inputCls}
              value={newReview.location}
              onChange={(e) => setNewReview((r) => ({ ...r, location: e.target.value }))}
              placeholder="City (e.g. Mumbai) — optional"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className={labelCls + ' mb-0 shrink-0'}>Rating</label>
            <div className="flex gap-1">
              {[1,2,3,4,5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setNewReview((r) => ({ ...r, rating: s }))}
                  className="p-0.5"
                >
                  <Star className={`w-5 h-5 transition-colors ${s <= newReview.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-600 fill-slate-600 hover:text-amber-300'}`} />
                </button>
              ))}
            </div>
            <input
              type="date"
              className={inputCls + ' w-auto'}
              value={newReview.date}
              onChange={(e) => setNewReview((r) => ({ ...r, date: e.target.value }))}
            />
          </div>
          <textarea
            rows={2}
            className={inputCls}
            value={newReview.comment}
            onChange={(e) => setNewReview((r) => ({ ...r, comment: e.target.value }))}
            placeholder="Review text (what the customer said about their experience)"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newReview.verified}
                onChange={(e) => setNewReview((r) => ({ ...r, verified: e.target.checked }))}
                className="accent-teal-500 w-4 h-4"
              />
              Verified buyer
            </label>
            <button
              type="button"
              onClick={() => {
                if (!newReview.name.trim() || !newReview.comment.trim()) return;
                const review: Review = {
                  id: `rev-${Date.now()}`,
                  userName: newReview.name.trim(),
                  userLocation: newReview.location.trim() || undefined,
                  rating: newReview.rating,
                  date: newReview.date,
                  comment: newReview.comment.trim(),
                  verifiedBuyer: newReview.verified,
                };
                const updated = [...form.reviews, review];
                const avg = updated.reduce((s, r) => s + r.rating, 0) / updated.length;
                set('reviews', updated);
                set('rating', Math.round(avg * 10) / 10);
                set('reviewsCount', updated.length);
                setNewReview({ name: '', location: '', rating: 5, date: new Date().toISOString().split('T')[0], comment: '', verified: true });
              }}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-400 font-bold text-xs"
            >
              + Add Review
            </button>
          </div>
        </div>
      </Section>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
      <h2 className="font-black text-teal-400 text-sm">{title}</h2>
      {children}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        type="number"
        className={inputCls}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
