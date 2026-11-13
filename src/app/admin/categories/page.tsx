'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Plus, Edit2, Trash2, X, Save, Loader2, Layers, GripVertical, UploadCloud } from 'lucide-react';
import type { Category, ProductFAQ, SEOMetadata } from '@/types';
import { CategoryService } from '@/services';
import { useToast } from '@/context/ToastContext';
import { ACCEPTED_CONTENT_TYPES, MAX_BYTES, contentTypeForFile, mediaTypeFor } from '@/lib/media';
import { uploadFilesToStore } from '@/lib/upload-client';

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

type FormState = Omit<Category, 'id' | 'productCount'>;

const emptyForm = (sortOrder: number): FormState => ({
  name: '',
  slug: '',
  description: '',
  image: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=600&q=80',
  iconName: '',
  parentId: null,
  sortOrder,
  isActive: true,
  subCategories: [],
  longDescription: '',
  faqs: [],
  seo: { metaTitle: '', metaDescription: '' },
});

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(0));
  const [slugTouched, setSlugTouched] = useState(false);
  const [subInput, setSubInput] = useState('');
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    setCategories(await CategoryService.getAll());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm(categories.length));
    setSlugTouched(false);
    setNewFaq({ question: '', answer: '' });
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditingId(c.id);
    const { id, productCount, ...rest } = c;
    void id;
    void productCount;
    setForm({ ...emptyForm(c.sortOrder), ...rest });
    setSlugTouched(true);
    setNewFaq({ question: '', answer: '' });
    setModalOpen(true);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!slugTouched && form.name) setForm((f) => ({ ...f, slug: slugify(f.name) }));
  }, [form.name, slugTouched]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category? Products in it will not be removed.')) return;
    await CategoryService.delete(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast('Category deleted', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Category name is required', 'error');
      return;
    }
    const payload: FormState = { ...form, slug: form.slug.trim() || slugify(form.name) };
    if (editingId) {
      await CategoryService.update(editingId, payload);
      showToast('Category updated', 'success');
    } else {
      await CategoryService.create(payload);
      showToast('Category created', 'success');
    }
    setModalOpen(false);
    load();
  };

  const addSub = () => {
    if (!subInput.trim()) return;
    set('subCategories', [...(form.subCategories ?? []), subInput.trim()]);
    setSubInput('');
  };

  // Upload a single category image (dev → local disk, prod → Vercel Blob).
  const uploadCategoryImage = async (fileList: FileList | File[]) => {
    const file = Array.from(fileList)[0];
    if (!file) return;
    const contentType = contentTypeForFile(file);
    if (mediaTypeFor(contentType) !== 'image') {
      showToast(`"${file.name}" is not a supported image`, 'error');
      return;
    }
    if (file.size > MAX_BYTES.image) {
      const limitMb = Math.round(MAX_BYTES.image / (1024 * 1024));
      showToast(`"${file.name}" exceeds the ${limitMb} MB image limit`, 'error');
      return;
    }
    setUploading(true);
    try {
      const [uploaded] = await uploadFilesToStore([file]);
      set('image', uploaded.url);
      showToast('Image uploaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Categories ({categories.length})
          </h1>
          <p className="text-xs text-slate-400 mt-1">Organise the catalog into browsable equipment categories.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((c) => (
              <div key={c.id} className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden">
                <div className="relative h-32 bg-slate-800">
                  {c.image && (
                    <Image src={c.image} alt={c.name} fill className="object-cover" referrerPolicy="no-referrer" />
                  )}
                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.isActive ? 'bg-emerald-500/90 text-slate-950' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-black text-white truncate">{c.name}</h3>
                      <p className="text-[10px] text-slate-500 font-mono truncate">/{c.slug}</p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 text-teal-400 text-[10px] font-bold">
                      <Layers className="w-3 h-3" /> {c.productCount ?? 0}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 min-h-[2rem]">{c.description}</p>
                  {c.subCategories && c.subCategories.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {c.subCategories.slice(0, 3).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 text-[10px]">
                          {s}
                        </span>
                      ))}
                      {c.subCategories.length > 3 && (
                        <span className="px-2 py-0.5 text-slate-500 text-[10px]">
                          +{c.subCategories.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-900">
                    <button
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full my-8 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h2 className="text-lg font-black">{editingId ? 'Edit Category' : 'New Category'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={labelCls}>Name *</label>
                <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} required />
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
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Image</label>
                <div className="flex gap-3">
                  {form.image && (
                    <div className="relative w-24 h-20 shrink-0 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                      <Image
                        src={form.image}
                        alt="Category preview"
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      if (e.dataTransfer.files?.length) uploadCategoryImage(e.dataTransfer.files);
                    }}
                    onClick={() => !uploading && fileInputRef.current?.click()}
                    className={`flex-1 flex flex-col items-center justify-center gap-1.5 py-5 px-3 rounded-xl border-2 border-dashed cursor-pointer transition-colors text-center ${
                      dragActive
                        ? 'border-teal-500 bg-teal-500/10'
                        : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
                    }`}
                  >
                    {uploading ? (
                      <Loader2 className="w-5 h-5 text-teal-400 animate-spin" />
                    ) : (
                      <UploadCloud className="w-5 h-5 text-teal-400" />
                    )}
                    <div className="text-[11px] font-semibold text-slate-200">
                      {uploading ? 'Uploading…' : 'Drop image or click to upload'}
                    </div>
                    <div className="text-[10px] text-slate-500">JPG/PNG/WebP/GIF/AVIF ≤ 5 MB</div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={Object.keys(ACCEPTED_CONTENT_TYPES)
                        .filter((t) => t.startsWith('image/'))
                        .join(',')}
                      hidden
                      onChange={(e) => {
                        if (e.target.files?.length) uploadCategoryImage(e.target.files);
                      }}
                    />
                  </div>
                </div>
                <input
                  className={`${inputCls} mt-2`}
                  placeholder="…or paste an image URL"
                  value={form.image}
                  onChange={(e) => set('image', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Parent Category</label>
                  <select
                    className={inputCls}
                    value={form.parentId ?? ''}
                    onChange={(e) => set('parentId', e.target.value || null)}
                  >
                    <option value="">None (top level)</option>
                    {categories
                      .filter((c) => c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sort Order</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.sortOrder}
                    onChange={(e) => set('sortOrder', Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Subcategories</label>
                {form.subCategories && form.subCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {form.subCategories.map((s, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-950 text-slate-200 text-[11px]"
                      >
                        <GripVertical className="w-3 h-3 text-slate-600" />
                        {s}
                        <button
                          type="button"
                          onClick={() => set('subCategories', form.subCategories!.filter((_, idx) => idx !== i))}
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
                    placeholder="Add subcategory"
                    value={subInput}
                    onChange={(e) => setSubInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSub();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={addSub}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                  >
                    Add
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set('isActive', e.target.checked)}
                  className="accent-teal-500 w-4 h-4"
                />
                Active (visible on storefront)
              </label>

              {/* Long Description */}
              <div>
                <label className={labelCls}>Long Description <span className="text-slate-500 font-normal">(optional — rich category intro for SEO)</span></label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={form.longDescription ?? ''}
                  onChange={(e) => set('longDescription', e.target.value)}
                  placeholder="Detailed description of this equipment category, its clinical use cases, and who it's for…"
                />
              </div>

              {/* SEO */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <p className="text-xs font-bold text-teal-400">SEO</p>
                <div>
                  <label className={labelCls}>Meta Title</label>
                  <input
                    className={inputCls}
                    value={(form.seo as SEOMetadata | undefined)?.metaTitle ?? ''}
                    onChange={(e) => set('seo', { ...(form.seo ?? { metaTitle: '', metaDescription: '' }), metaTitle: e.target.value })}
                    placeholder="Defaults to auto-generated title"
                  />
                </div>
                <div>
                  <label className={labelCls}>Meta Description</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={(form.seo as SEOMetadata | undefined)?.metaDescription ?? ''}
                    onChange={(e) => set('seo', { ...(form.seo ?? { metaTitle: '', metaDescription: '' }), metaDescription: e.target.value })}
                    placeholder="Defaults to auto-generated description"
                  />
                </div>
              </div>

              {/* FAQs */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <p className="text-xs font-bold text-teal-400">FAQs <span className="text-slate-500 font-normal">(appear in Google AI Overviews)</span></p>
                {(form.faqs ?? []).length > 0 && (
                  <div className="space-y-2">
                    {(form.faqs ?? []).map((faq) => (
                      <div key={faq.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-white">{faq.question}</p>
                          <button
                            type="button"
                            onClick={() => set('faqs', (form.faqs ?? []).filter((f) => f.id !== faq.id))}
                            className="shrink-0 p-1 rounded text-rose-400"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
                <input
                  className={inputCls}
                  value={newFaq.question}
                  onChange={(e) => setNewFaq((f) => ({ ...f, question: e.target.value }))}
                  placeholder="Question"
                />
                <textarea
                  rows={2}
                  className={inputCls}
                  value={newFaq.answer}
                  onChange={(e) => setNewFaq((f) => ({ ...f, answer: e.target.value }))}
                  placeholder="Answer"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
                    const faq: ProductFAQ = { id: `faq-${Date.now()}`, question: newFaq.question.trim(), answer: newFaq.answer.trim() };
                    set('faqs', [...(form.faqs ?? []), faq]);
                    setNewFaq({ question: '', answer: '' });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-400 font-bold text-xs"
                >
                  + Add FAQ
                </button>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
