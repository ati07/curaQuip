'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Tag, Search, Package } from 'lucide-react';
import type { Product } from '@/types';
import { ProductService } from '@/services';

interface BrandStat {
  name: string;
  total: number;
  published: number;
  rentable: number;
  avgRating: number;
}

export default function AdminBrandsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    ProductService.getAll()
      .then(setProducts)
      .finally(() => setLoading(false));
  }, []);

  const brands = useMemo<BrandStat[]>(() => {
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const key = p.brand?.trim() || 'Unbranded';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries())
      .map(([name, items]) => ({
        name,
        total: items.length,
        published: items.filter((i) => i.status === 'published').length,
        rentable: items.filter((i) => i.rental.enabled).length,
        avgRating:
          items.reduce((s, i) => s + (i.rating || 0), 0) / (items.length || 1),
      }))
      .sort((a, b) => b.total - a.total);
  }, [products]);

  const filtered = brands.filter((b) => b.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Brands ({brands.length})</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manufacturers represented across the catalog. Brands are derived from product records.
          </p>
        </div>
        <div className="relative">
          <input
            type="search"
            placeholder="Search brands…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full sm:w-64 pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((b) => (
            <div key={b.name} className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center">
                  <Tag className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-black text-white">{b.name}</h3>
                  <p className="text-[10px] text-slate-500">Avg rating {b.avgRating.toFixed(1)} ★</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Stat label="Products" value={b.total} />
                <Stat label="Published" value={b.published} />
                <Stat label="Rentable" value={b.rentable} />
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full flex flex-col items-center py-16 text-slate-500">
              <Package className="w-8 h-8 mb-2" />
              No brands found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-900 py-3">
      <div className="text-lg font-black text-white">{value}</div>
      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide">{label}</div>
    </div>
  );
}
