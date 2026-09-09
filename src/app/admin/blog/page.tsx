'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Edit2, Trash2, Loader2, Search, ExternalLink } from 'lucide-react';
import type { BlogPost } from '@/types';
import { BlogService } from '@/services';
import { useToast } from '@/context/ToastContext';

export default function AdminBlogPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  useEffect(() => {
    BlogService.getAll()
      .then(setPosts)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this article permanently?')) return;
    await BlogService.delete(id);
    setPosts((prev) => prev.filter((p) => p.id !== id));
    showToast('Article deleted', 'success');
  };

  const filtered = posts.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (query.trim()) return p.title.toLowerCase().includes(query.trim().toLowerCase());
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Blog & Articles ({posts.length})</h1>
          <p className="text-xs text-slate-400 mt-1">Publish care guides, product insights, and clinical resources.</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> New Article
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <input
            type="search"
            placeholder="Search articles…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="p-4">Article</th>
                <th className="p-4">Category</th>
                <th className="p-4">Author</th>
                <th className="p-4">Status</th>
                <th className="p-4">Published</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-900/50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                        {p.featuredImage && (
                          <Image src={p.featuredImage} alt={p.title} fill className="object-cover" referrerPolicy="no-referrer" />
                        )}
                      </div>
                      <Link href={`/admin/blog/${p.id}/edit`} className="font-bold text-white max-w-[240px] truncate hover:text-teal-400">
                        {p.title}
                      </Link>
                    </div>
                  </td>
                  <td className="p-4 text-slate-400">{p.category}</td>
                  <td className="p-4 text-slate-400">{p.author.name}</td>
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                        p.status === 'published' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-700/40 text-slate-300'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{p.publishedAt}</td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {p.status === 'published' && (
                        <Link
                          href={`/blog/${p.slug}`}
                          target="_blank"
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300"
                          title="View live"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      )}
                      <button
                        onClick={() => router.push(`/admin/blog/${p.id}/edit`)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    No articles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
