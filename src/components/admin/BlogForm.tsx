'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Save, ArrowLeft, Loader2, X } from 'lucide-react';
import type { BlogPost } from '@/types';
import { BlogService } from '@/services';
import { useToast } from '@/context/ToastContext';

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

type FormState = Omit<BlogPost, 'id' | 'publishedAt'>;

const empty = (): FormState => ({
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  featuredImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80',
  author: { name: 'Zimedcare Care Team', role: 'Clinical Editorial', bio: '' },
  category: 'Care Guides',
  tags: [],
  readingTime: '4 min read',
  status: 'draft',
  seo: { metaTitle: '', metaDescription: '' },
});

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

export default function BlogForm({ postId }: { postId?: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = Boolean(postId);

  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<FormState>(empty());
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (!postId) return;
    BlogService.getAll()
      .then((posts) => {
        const found = posts.find((p) => p.id === postId);
        if (found) {
          const { id, publishedAt, ...rest } = found;
          void id;
          void publishedAt;
          setForm(rest);
          setSlugTouched(true);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => setLoading(false));
  }, [postId]);

  useEffect(() => {
    if (!slugTouched && form.title) setForm((f) => ({ ...f, slug: slugify(f.title) }));
  }, [form.title, slugTouched]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const addTag = () => {
    if (!tagInput.trim()) return;
    set('tags', [...form.tags, tagInput.trim()]);
    setTagInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.excerpt.trim()) {
      showToast('Title and excerpt are required', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        seo: {
          ...form.seo,
          metaTitle: form.seo.metaTitle.trim() || form.title,
          metaDescription: form.seo.metaDescription.trim() || form.excerpt,
        },
      };
      if (isEdit && postId) {
        await BlogService.update(postId, payload);
        showToast('Article updated', 'success');
      } else {
        await BlogService.create(payload);
        showToast('Article created', 'success');
      }
      router.push('/admin/blog');
    } catch (err) {
      console.error(err);
      showToast('Failed to save article', 'error');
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
        <p className="text-slate-400">Article not found.</p>
        <button onClick={() => router.push('/admin/blog')} className="mt-4 text-teal-400 font-bold text-sm hover:underline">
          Back to blog
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/blog')}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-2xl font-black text-white tracking-tight">
            {isEdit ? 'Edit Article' : 'New Article'}
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60 self-start sm:self-auto"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isEdit ? 'Save Changes' : 'Publish Article'}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div>
              <label className={labelCls}>Title *</label>
              <input className={inputCls} value={form.title} onChange={(e) => set('title', e.target.value)} required />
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
              <label className={labelCls}>Excerpt *</label>
              <textarea rows={2} className={inputCls} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Content (Markdown supported)</label>
              <textarea
                rows={16}
                className={`${inputCls} font-mono leading-relaxed`}
                value={form.content}
                onChange={(e) => set('content', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-black text-teal-400 text-sm">Publishing</h2>
            <div>
              <label className={labelCls}>Status</label>
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => set('status', e.target.value as BlogPost['status'])}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input className={inputCls} value={form.category} onChange={(e) => set('category', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Reading Time</label>
              <input className={inputCls} value={form.readingTime} onChange={(e) => set('readingTime', e.target.value)} />
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-black text-teal-400 text-sm">Featured Image</h2>
            {form.featuredImage && (
              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-800">
                <Image src={form.featuredImage} alt="Featured" fill className="object-cover" referrerPolicy="no-referrer" />
              </div>
            )}
            <input className={inputCls} value={form.featuredImage} onChange={(e) => set('featuredImage', e.target.value)} />
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-black text-teal-400 text-sm">Author</h2>
            <div>
              <label className={labelCls}>Name</label>
              <input
                className={inputCls}
                value={form.author.name}
                onChange={(e) => set('author', { ...form.author, name: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Role</label>
              <input
                className={inputCls}
                value={form.author.role}
                onChange={(e) => set('author', { ...form.author, role: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Bio</label>
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Short credential bio shown on article page (e.g. 'Certified Biomedical Equipment Technician with 8 years...')"
                value={form.author.bio ?? ''}
                onChange={(e) => set('author', { ...form.author, bio: e.target.value })}
              />
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-3">
            <h2 className="font-black text-teal-400 text-sm">Tags</h2>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.tags.map((t, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-slate-200 text-[11px]">
                    {t}
                    <button type="button" onClick={() => set('tags', form.tags.filter((_, idx) => idx !== i))} className="text-rose-400">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                className={inputCls}
                placeholder="Add tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <button type="button" onClick={addTag} className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">
                Add
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-black text-teal-400 text-sm">SEO</h2>
            <div>
              <label className={labelCls}>Meta Title</label>
              <input
                className={inputCls}
                value={form.seo.metaTitle}
                onChange={(e) => set('seo', { ...form.seo, metaTitle: e.target.value })}
                placeholder="Defaults to title"
              />
            </div>
            <div>
              <label className={labelCls}>Meta Description</label>
              <textarea
                rows={3}
                className={inputCls}
                value={form.seo.metaDescription}
                onChange={(e) => set('seo', { ...form.seo, metaDescription: e.target.value })}
                placeholder="Defaults to excerpt"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
