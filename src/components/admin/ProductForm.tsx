'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Save, X, Plus, ArrowLeft, Loader2, Trash2, Star, UploadCloud } from 'lucide-react';
import type {
  Product,
  Category,
  ProductType,
  ProductStatus,
  ProductImage,
  ProductSpecification,
} from '@/types';
import { ProductService, CategoryService } from '@/services';
import { useToast } from '@/context/ToastContext';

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
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const cats = await CategoryService.getAll();
      setCategories(cats);
      if (productId) {
        const existing = await ProductService.getById(productId);
        if (existing) {
          const { ...rest } = existing;
          setForm(rest);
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

  const primaryImageId = useMemo(
    () => form.images.find((i) => i.isPrimary)?.id ?? form.images[0]?.id,
    [form.images]
  );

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

  const addImage = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    const img: ProductImage = {
      id: `img-${Date.now()}`,
      url,
      alt: form.name || 'Product image',
      isPrimary: form.images.length === 0,
      sortOrder: form.images.length,
    };
    set('images', [...form.images, img]);
    setNewImageUrl('');
  };

  const appendImages = (urls: string[]) => {
    setForm((f) => {
      const startOrder = f.images.length;
      const additions: ProductImage[] = urls.map((url, idx) => ({
        id: `img-${Date.now()}-${idx}`,
        url,
        alt: f.name || 'Product image',
        isPrimary: f.images.length === 0 && idx === 0,
        sortOrder: startOrder + idx,
      }));
      return { ...f, images: [...f.images, ...additions] };
    });
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      showToast('Please choose image files only', 'error');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      files.forEach((f) => body.append('file', f));
      const res = await fetch('/api/uploads', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Upload failed', 'error');
        return;
      }
      appendImages((data.files as { url: string }[]).map((f) => f.url));
      showToast(`${data.files.length} image${data.files.length > 1 ? 's' : ''} uploaded`, 'success');
    } catch {
      showToast('Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const setPrimaryImage = (id: string) =>
    set('images', form.images.map((i) => ({ ...i, isPrimary: i.id === id })));

  const removeImage = (id: string) => {
    const remaining = form.images.filter((i) => i.id !== id);
    if (remaining.length && !remaining.some((i) => i.isPrimary)) remaining[0].isPrimary = true;
    set('images', remaining);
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
        {form.images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {form.images.map((img) => (
              <div
                key={img.id}
                className={`relative rounded-xl overflow-hidden border ${
                  img.id === primaryImageId ? 'border-teal-500' : 'border-slate-800'
                }`}
              >
                <div className="relative aspect-4/3 bg-slate-800">
                  <Image src={img.url} alt={img.alt} fill className="object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="absolute top-1.5 right-1.5 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(img.id)}
                    title="Set as primary"
                    className={`p-1 rounded-md ${
                      img.id === primaryImageId ? 'bg-teal-500 text-slate-950' : 'bg-slate-950/80 text-slate-300'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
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
            {uploading ? 'Uploading…' : 'Drag & drop images here, or click to browse'}
          </div>
          <div className="text-[11px] text-slate-500">JPG, PNG, WebP, GIF or AVIF · up to 5 MB each</div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) uploadFiles(e.target.files);
            }}
          />
        </div>

        {/* Optional: attach an externally hosted image by URL */}
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="…or paste an image URL (https://…)"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addImage();
              }
            }}
          />
          <button
            type="button"
            onClick={addImage}
            className="px-3 py-2 rounded-xl border border-slate-700 text-slate-200 font-bold text-xs whitespace-nowrap hover:bg-slate-800"
          >
            Add URL
          </button>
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
            label="Sale Price (₹)"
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
          <label className={labelCls}>Meta Title</label>
          <input
            className={inputCls}
            value={form.seo.metaTitle}
            onChange={(e) => set('seo', { ...form.seo, metaTitle: e.target.value })}
            placeholder="Defaults to product name"
          />
        </div>
        <div>
          <label className={labelCls}>Meta Description</label>
          <textarea
            rows={2}
            className={inputCls}
            value={form.seo.metaDescription}
            onChange={(e) => set('seo', { ...form.seo, metaDescription: e.target.value })}
            placeholder="Defaults to short description"
          />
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
