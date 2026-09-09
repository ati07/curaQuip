'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, Edit2, Trash2, Copy, Loader2 } from 'lucide-react';
import { Product, Category } from '@/types';
import { ProductService, CategoryService } from '@/services';
import { useToast } from '@/context/ToastContext';

const STATUS_STYLES: Record<Product['status'], string> = {
  published: 'bg-emerald-500/10 text-emerald-400',
  draft: 'bg-slate-700/40 text-slate-300',
  archived: 'bg-slate-700/40 text-slate-500',
  out_of_stock: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [prods, cats] = await Promise.all([ProductService.getAll(), CategoryService.getAll()]);
      setProducts(prods);
      setCategories(cats);
      setLoading(false);
    }
    load();
  }, []);

  const handleDeleteProduct = async (id: string) => {
    if (confirm('Are you sure you want to remove this medical equipment model?')) {
      await ProductService.delete(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Equipment removed successfully', 'success');
    }
  };

  const handleDuplicate = async (id: string) => {
    const copy = await ProductService.duplicate(id);
    if (copy) {
      setProducts((prev) => [copy, ...prev]);
      showToast('Product duplicated as draft', 'success');
    }
  };

  const filtered = products.filter((p) => {
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Medical Equipment Inventory ({products.length})
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure clinical specifications, purchase pricing, rental tiers, and physical stock.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Equipment Model
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <input
            type="search"
            placeholder="Search by equipment name, brand, SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Equipment Table */}
      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="p-4">Equipment</th>
                <th className="p-4">Brand / SKU</th>
                <th className="p-4">Category</th>
                <th className="p-4">Status</th>
                <th className="p-4">Purchase Price</th>
                <th className="p-4">Monthly Rent</th>
                <th className="p-4">Stock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {filtered.map((product) => {
                const primaryImg = product.images.find((i) => i.isPrimary) || product.images[0];
                const isLowStock = product.inventory.quantity <= (product.inventory.lowStockThreshold || 2);
                return (
                  <tr key={product.id} className="hover:bg-slate-900/50">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-slate-800">
                          {primaryImg && (
                            <Image
                              src={primaryImg.url}
                              alt={product.name}
                              fill
                              className="object-cover"
                              referrerPolicy="no-referrer"
                            />
                          )}
                        </div>
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="font-bold text-white max-w-[200px] truncate hover:text-teal-400"
                        >
                          {product.name}
                        </Link>
                      </div>
                    </td>
                    <td className="p-4 text-slate-400">
                      <div className="font-semibold text-slate-300">{product.brand}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{product.sku}</div>
                    </td>
                    <td className="p-4 text-slate-400">
                      <div>{product.subCategory}</div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold capitalize ${STATUS_STYLES[product.status]}`}
                      >
                        {product.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-white">
                      {product.purchase.enabled ? (
                        `₹${product.purchase.salePrice.toLocaleString('en-IN')}`
                      ) : (
                        <span className="text-slate-600">Rental Only</span>
                      )}
                    </td>
                    <td className="p-4 font-bold text-teal-400">
                      {product.rental.enabled ? (
                        `₹${(product.rental.monthly || 3000).toLocaleString('en-IN')}/mo`
                      ) : (
                        <span className="text-slate-600">Buy Only</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                          isLowStock
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                      >
                        {product.inventory.quantity} units
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => router.push(`/admin/products/${product.id}/edit`)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 transition-colors"
                          title="Edit specifications"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(product.id)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400 transition-colors"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-500">
                    No equipment matches your filters.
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
