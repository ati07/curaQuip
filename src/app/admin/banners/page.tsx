'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Plus, Edit2, Trash2, X, Save, Loader2, Eye, EyeOff, UploadCloud } from 'lucide-react';
import type { Banner, BannerCta } from '@/types';
import { CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';
import { ACCEPTED_CONTENT_TYPES, MAX_BYTES, contentTypeForFile, mediaTypeFor } from '@/lib/media';
import { uploadFilesToStore } from '@/lib/upload-client';

type FormState = Omit<Banner, 'id'>;

const MAX_CTAS = 3;

/** Default buttons for a brand-new banner (matches the classic hero). */
const defaultCtas = (): BannerCta[] => [
  { text: 'Book Repair', url: '/repair' },
  { text: 'Rent Equipment', url: '/shop?type=rental' },
  { text: 'Buy Equipment', url: '/shop?type=buy' },
];

const empty = (sortOrder: number): FormState => ({
  heading: '',
  description: '',
  ctaText: 'Shop Now',
  ctaUrl: '/products',
  ctas: defaultCtas(),
  badge: '',
  desktopImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=80',
  mobileImage: '',
  isActive: true,
  sortOrder,
});

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

/**
 * Single banner image field: drag/click-to-upload (dev → local disk, prod →
 * Vercel Blob, same split as the product/category forms) with a live preview,
 * plus a paste-URL fallback. Writes the resulting URL back via `onChange`.
 */
function ImageUploadField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  optional?: boolean;
}) {
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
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
      onChange(uploaded.url);
      showToast('Image uploaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div>
      <label className={labelCls}>
        {label}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      <div className="flex gap-3">
        {value && (
          <div className="relative w-24 h-16 shrink-0 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
            <Image
              src={value}
              alt={`${label} preview`}
              fill
              sizes="96px"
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
            if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
          }}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`flex-1 flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-xl border-2 border-dashed cursor-pointer transition-colors text-center ${
            dragActive ? 'border-teal-500 bg-teal-500/10' : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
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
              if (e.target.files?.length) handleFiles(e.target.files);
            }}
          />
        </div>
      </div>
      <input
        className={`${inputCls} mt-2`}
        placeholder="…or paste an image URL"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default function AdminBannersPage() {
  const { showToast } = useToast();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty(0));

  const load = async () => {
    setLoading(true);
    setBanners(await CMSService.getBanners());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty(banners.length));
    setModalOpen(true);
  };

  const openEdit = (b: Banner) => {
    setEditingId(b.id);
    const { id, ...rest } = b;
    void id;
    // Existing banners with no configured buttons get the default set so it
    // shows on the storefront and stays editable here.
    const ctas = rest.ctas && rest.ctas.length > 0 ? rest.ctas : defaultCtas();
    setForm({ ...rest, ctas });
    setModalOpen(true);
  };

  // CTA button list editors.
  const ctas = form.ctas ?? [];
  const setCtas = (next: BannerCta[]) => set('ctas', next);
  const updateCta = (i: number, key: keyof BannerCta, value: string) =>
    setCtas(ctas.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)));
  const addCta = () => setCtas([...ctas, { text: '', url: '' }]);
  const removeCta = (i: number) => setCtas(ctas.filter((_, idx) => idx !== i));

  const toggleActive = async (b: Banner) => {
    const { id, ...rest } = b;
    await CMSService.saveBanner({ ...rest, isActive: !b.isActive }, id);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this banner?')) return;
    await CMSService.deleteBanner(id);
    setBanners((prev) => prev.filter((b) => b.id !== id));
    showToast('Banner deleted', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.heading.trim()) {
      showToast('Heading is required', 'error');
      return;
    }
    // Drop blank button rows before saving.
    const cleanCtas = (form.ctas ?? []).filter((c) => c.text.trim() && c.url.trim());
    await CMSService.saveBanner({ ...form, ctas: cleanCtas }, editingId ?? undefined);
    showToast(editingId ? 'Banner updated' : 'Banner created', 'success');
    setModalOpen(false);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Homepage Banners ({banners.length})</h1>
          <p className="text-xs text-slate-400 mt-1">Manage the hero carousel shown on the storefront homepage.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          {banners
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((b) => (
              <div
                key={b.id}
                className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="relative w-full sm:w-64 h-40 sm:h-auto bg-slate-800 shrink-0">
                  {b.desktopImage && (
                    <Image src={b.desktopImage} alt={b.heading} fill sizes="(max-width: 640px) 100vw, 256px" className="object-cover" referrerPolicy="no-referrer" />
                  )}
                </div>
                <div className="flex-1 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {b.badge && (
                        <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-400 text-[10px] font-bold">
                          {b.badge}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          b.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-700/40 text-slate-400'
                        }`}
                      >
                        {b.isActive ? 'Active' : 'Hidden'}
                      </span>
                      <span className="text-[10px] text-slate-500">Order {b.sortOrder}</span>
                    </div>
                    <h3 className="font-black text-white">{b.heading}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{b.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {(b.ctas && b.ctas.length > 0
                        ? b.ctas
                        : b.ctaText && b.ctaUrl
                          ? [{ text: b.ctaText, url: b.ctaUrl }]
                          : []
                      ).map((cta, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 font-mono"
                          title={cta.url}
                        >
                          {cta.text}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleActive(b)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300"
                      title={b.isActive ? 'Hide' : 'Show'}
                    >
                      {b.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => openEdit(b)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400" title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(b.id)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          {banners.length === 0 && (
            <div className="text-center py-16 text-slate-500">No banners yet.</div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full my-8 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h2 className="text-lg font-black">{editingId ? 'Edit Banner' : 'New Banner'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={labelCls}>Heading *</label>
                <input className={inputCls} value={form.heading} onChange={(e) => set('heading', e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => set('description', e.target.value)} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`${labelCls} mb-0`}>Buttons</label>
                  {ctas.length < MAX_CTAS && (
                    <button
                      type="button"
                      onClick={addCta}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-400 text-[11px] font-semibold"
                    >
                      <Plus className="w-3 h-3" /> Add button
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {ctas.map((cta, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 w-4 shrink-0 text-center">{i + 1}</span>
                      <input
                        className={`${inputCls} flex-1`}
                        placeholder="Button text"
                        value={cta.text}
                        onChange={(e) => updateCta(i, 'text', e.target.value)}
                      />
                      <input
                        className={`${inputCls} flex-1 font-mono`}
                        placeholder="/shop?type=buy"
                        value={cta.url}
                        onChange={(e) => updateCta(i, 'url', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => removeCta(i)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400 shrink-0"
                        title="Remove button"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {ctas.length === 0 && (
                    <p className="text-[11px] text-slate-500">No buttons — add up to {MAX_CTAS}.</p>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 mt-1.5">
                  Styled by position: 1st = solid teal, 2nd = dark, 3rd = outline. Max {MAX_CTAS}.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Badge</label>
                  <input className={inputCls} value={form.badge ?? ''} onChange={(e) => set('badge', e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Sort Order</label>
                  <input type="number" className={inputCls} value={form.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} />
                </div>
              </div>
              <ImageUploadField
                label="Desktop Image"
                value={form.desktopImage}
                onChange={(url) => set('desktopImage', url)}
              />
              <ImageUploadField
                label="Mobile Image"
                value={form.mobileImage ?? ''}
                onChange={(url) => set('mobileImage', url)}
                optional
              />
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set('isActive', e.target.checked)}
                  className="accent-teal-500 w-4 h-4"
                />
                Active
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs">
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
