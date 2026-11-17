'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Save,
  Loader2,
  Eye,
  EyeOff,
  UploadCloud,
  Wrench,
  Images,
} from 'lucide-react';
import type { RepairGalleryItem } from '@/types';
import { RepairGalleryService, ProductService } from '@/services';
import { useToast } from '@/context/ToastContext';
import { ACCEPTED_CONTENT_TYPES, MAX_BYTES, contentTypeForFile, mediaTypeFor } from '@/lib/media';
import { uploadFilesToStore } from '@/lib/upload-client';

type FormState = Omit<RepairGalleryItem, 'id'>;

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

const empty = (brand: string, sortOrder: number): FormState => ({
  brand,
  title: '',
  description: '',
  imageUrl: '',
  altText: '',
  sortOrder,
  isActive: true,
});

function ImageUploadField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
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
      showToast(`"${file.name}" exceeds the ${Math.round(MAX_BYTES.image / (1024 * 1024))} MB limit`, 'error');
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
      <label className={labelCls}>Repair Photo</label>
      <div className="flex gap-3">
        {value && (
          <div className="relative w-24 h-16 shrink-0 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
            <Image src={value} alt="Preview" fill sizes="96px" className="object-cover" referrerPolicy="no-referrer" />
          </div>
        )}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => { e.preventDefault(); setDragActive(false); if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files); }}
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
            {uploading ? 'Uploading…' : 'Drop repair photo or click to upload'}
          </div>
          <div className="text-[10px] text-slate-500">JPG/PNG/WebP ≤ 5 MB</div>
          <input
            ref={fileInputRef}
            type="file"
            accept={Object.keys(ACCEPTED_CONTENT_TYPES).filter((t) => t.startsWith('image/')).join(',')}
            hidden
            onChange={(e) => { if (e.target.files?.length) handleFiles(e.target.files); }}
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

export default function AdminRepairGalleryPage() {
  const { showToast } = useToast();
  const [brands, setBrands] = useState<string[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [items, setItems] = useState<RepairGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty('', 0));
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load brands on mount
  useEffect(() => {
    ProductService.getBrands().then((b) => {
      setBrands(b);
      if (b.length > 0) setSelectedBrand(b[0]);
    });
  }, []);

  // Load gallery items when brand changes
  useEffect(() => {
    if (!selectedBrand) return;
    setLoading(true);
    RepairGalleryService.getAll().then((all) => {
      setItems(all.filter((i) => i.brand === selectedBrand));
      setLoading(false);
    });
  }, [selectedBrand]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty(selectedBrand, items.length));
    setModalOpen(true);
  };

  const openEdit = (item: RepairGalleryItem) => {
    setEditingId(item.id);
    setForm({ brand: item.brand, title: item.title, description: item.description ?? '', imageUrl: item.imageUrl, altText: item.altText ?? '', sortOrder: item.sortOrder, isActive: item.isActive });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.imageUrl) { showToast('Please upload or paste an image URL', 'error'); return; }
    if (!form.title.trim()) { showToast('Title is required', 'error'); return; }
    setSaving(true);
    try {
      const saved = await RepairGalleryService.save({ ...form, brand: selectedBrand }, editingId ?? undefined);
      if (editingId) {
        setItems((prev) => prev.map((i) => (i.id === editingId ? saved : i)));
        showToast('Photo updated', 'success');
      } else {
        setItems((prev) => [...prev, saved]);
        showToast('Photo added', 'success');
      }
      setModalOpen(false);
    } catch {
      showToast('Save failed. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await RepairGalleryService.delete(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      showToast('Photo deleted', 'success');
    } catch {
      showToast('Delete failed.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (item: RepairGalleryItem) => {
    try {
      const saved = await RepairGalleryService.save({ ...item, isActive: !item.isActive }, item.id);
      setItems((prev) => prev.map((i) => (i.id === item.id ? saved : i)));
    } catch {
      showToast('Update failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <Images className="w-5 h-5 text-teal-400" /> Repair Gallery
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Upload real repair photos per brand. These appear on the brand repair page.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={!selectedBrand}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Photo
        </button>
      </div>

      {/* Brand Selector */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-2">
        <span className="text-xs font-bold text-slate-400 self-center mr-2">Brand:</span>
        {brands.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setSelectedBrand(b)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              selectedBrand === b
                ? 'bg-teal-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {b}
          </button>
        ))}
        {brands.length === 0 && (
          <span className="text-xs text-slate-500">No brands found. Add products first.</span>
        )}
      </div>

      {/* Gallery Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Wrench className="w-10 h-10 text-slate-700 mx-auto" />
          <p className="text-sm font-bold text-slate-400">No repair photos for {selectedBrand} yet</p>
          <p className="text-xs text-slate-500">Click "Add Photo" to upload the first repair image.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`bg-slate-950 border rounded-2xl overflow-hidden transition-opacity ${
                item.isActive ? 'border-slate-800' : 'border-slate-800 opacity-50'
              }`}
            >
              {/* Image */}
              <div className="relative aspect-video bg-slate-900">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.altText || item.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-700">
                    <Wrench className="w-10 h-10" />
                  </div>
                )}
                {/* Sort order badge */}
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-slate-950/80 text-[10px] font-bold text-slate-300">
                  #{item.sortOrder + 1}
                </div>
              </div>

              {/* Info */}
              <div className="p-4 space-y-3">
                <div>
                  <div className="text-sm font-bold text-white leading-tight">{item.title}</div>
                  {item.description && (
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.description}</div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors"
                  >
                    <Edit2 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors"
                    title={item.isActive ? 'Hide' : 'Show'}
                  >
                    {item.isActive ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {item.isActive ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-bold transition-colors disabled:opacity-50"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h2 className="text-sm font-black text-white">
                {editingId ? 'Edit Repair Photo' : `Add Repair Photo — ${selectedBrand}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <ImageUploadField value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />

              <div>
                <label className={labelCls}>Title <span className="text-rose-400">*</span></label>
                <input
                  className={inputCls}
                  placeholder="e.g. Oxygen Concentrator Board Replacement"
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  className={`${inputCls} resize-none`}
                  rows={3}
                  placeholder="e.g. Replaced faulty flow sensor and sieve beds. Tested at 95%+ purity."
                  value={form.description ?? ''}
                  onChange={(e) => set('description', e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Alt Text (for accessibility)</label>
                <input
                  className={inputCls}
                  placeholder="e.g. Technician repairing Philips oxygen concentrator"
                  value={form.altText ?? ''}
                  onChange={(e) => set('altText', e.target.value)}
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={labelCls}>Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={form.sortOrder}
                    onChange={(e) => set('sortOrder', Number(e.target.value))}
                  />
                </div>
                <div className="flex items-end pb-0.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <div
                      onClick={() => set('isActive', !form.isActive)}
                      className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${form.isActive ? 'bg-teal-500' : 'bg-slate-700'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-xs font-bold text-slate-300">{form.isActive ? 'Visible' : 'Hidden'}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {editingId ? 'Update Photo' : 'Add Photo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
