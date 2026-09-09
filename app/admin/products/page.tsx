'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  Sparkles,
  AlertTriangle,
  Layers,
  Save,
} from 'lucide-react';
import { Product, Category } from '@/types';
import { ProductService, CategoryService } from '@/services';
import { useToast } from '@/context/ToastContext';

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    brand: '',
    sku: '',
    categoryId: 'cat-beds',
    subCategory: 'Electric Beds',
    shortDescription: '',
    description: '',
    warranty: '1 Year Warranty',
    purchase: {
      enabled: true,
      mrp: 45000,
      salePrice: 38000,
    },
    rental: {
      enabled: true,
      daily: 300,
      weekly: 1500,
      monthly: 4000,
      securityDeposit: 5000,
      minimumPeriodDays: 7,
    },
    inventory: {
      quantity: 8,
      reserved: 0,
      lowStockThreshold: 2,
    },
    specifications: [
      { id: '1', name: 'Weight Capacity', value: '180 kg' },
      { id: '2', name: 'Power Requirement', value: '220V AC, 50Hz' },
    ],
    features: ['Biomedical Grade Steel', 'Emergency CPR Lever'],
    images: [
      {
        id: 'img-1',
        url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80',
        alt: 'Equipment',
        isPrimary: true,
      },
    ],
  });

  // Specs helper
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecVal, setNewSpecVal] = useState('');

  // Features helper
  const [newFeatureText, setNewFeatureText] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [prods, cats] = await Promise.all([
        ProductService.getAll(),
        CategoryService.getAll(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setLoading(false);
    }
    load();
  }, []);

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      brand: '',
      sku: `CQ-${Math.floor(1000 + Math.random() * 9000)}`,
      categoryId: categories[0]?.id || 'cat-beds',
      subCategory: 'Hospital Equipment',
      shortDescription: '',
      description: '',
      warranty: '1 Year Clinical Warranty',
      purchase: {
        enabled: true,
        mrp: 30000,
        salePrice: 25000,
      },
      rental: {
        enabled: true,
        daily: 200,
        weekly: 1000,
        monthly: 3500,
        securityDeposit: 4000,
        minimumPeriodDays: 7,
      },
      inventory: {
        quantity: 5,
        reserved: 0,
        lowStockThreshold: 2,
      },
      specifications: [
        { id: '1', name: 'Power Requirement', value: '220V AC' },
        { id: '2', name: 'Sterilization Standard', value: 'ISO 13485:2016' },
      ],
      features: ['Biomedical Certified', 'Sanitized and Calibrated'],
      images: [
        {
          id: 'img-1',
          url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80',
          alt: 'Product',
          isPrimary: true,
        },
      ],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormData({ ...p });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm('Are you sure you want to remove this medical equipment model?')) {
      await ProductService.delete(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Equipment removed successfully', 'success');
    }
  };

  const handleAddSpec = () => {
    if (!newSpecKey.trim() || !newSpecVal.trim()) return;
    setFormData((prev) => ({
      ...prev,
      specifications: [
        ...(prev.specifications || []),
        {
          id: `spec-${Date.now()}`,
          name: newSpecKey.trim(),
          value: newSpecVal.trim(),
        },
      ],
    }));
    setNewSpecKey('');
    setNewSpecVal('');
  };

  const handleRemoveSpec = (specId: string) => {
    setFormData((prev) => ({
      ...prev,
      specifications: (prev.specifications || []).filter((s) => s.id !== specId),
    }));
  };

  const handleAddFeature = () => {
    if (!newFeatureText.trim()) return;
    setFormData((prev) => ({
      ...prev,
      features: [...(prev.features || []), newFeatureText.trim()],
    }));
    setNewFeatureText('');
  };

  const handleRemoveFeature = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      features: (prev.features || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.brand) {
      showToast('Please provide equipment name and brand', 'error');
      return;
    }

    try {
      if (editingProduct) {
        const updated = await ProductService.update(editingProduct.id, formData);
        if (updated) {
          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          showToast('Product specifications updated successfully', 'success');
        }
      } else {
        const created = await ProductService.create(formData as Omit<Product, 'id' | 'createdAt' | 'updatedAt'>);
        setProducts([created, ...products]);
        showToast('New medical equipment added to catalog', 'success');
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Failed to save product', 'error');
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

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Equipment Model
        </button>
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
      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
              <th className="p-4">Equipment</th>
              <th className="p-4">Brand / SKU</th>
              <th className="p-4">Category</th>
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
                      <div className="font-bold text-white max-w-[200px] truncate">
                        {product.name}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-slate-400">
                    <div className="font-semibold text-slate-300">{product.brand}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{product.sku}</div>
                  </td>
                  <td className="p-4 text-slate-400">
                    <div>{product.subCategory}</div>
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
                        onClick={() => handleOpenEditModal(product)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 transition-colors"
                        title="Edit specifications"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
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
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-3xl w-full my-8 text-white space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="text-lg font-black text-white">
                {editingProduct ? 'Edit Medical Equipment' : 'Add New Medical Equipment Model'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-6 text-xs">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Equipment Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Brand *</label>
                  <input
                    type="text"
                    required
                    value={formData.brand || ''}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={formData.sku || ''}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category</label>
                  <select
                    value={formData.categoryId || ''}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={formData.subCategory || ''}
                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Descriptions */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Short Description</label>
                <input
                  type="text"
                  value={formData.shortDescription || ''}
                  onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Clinical Description</label>
                <textarea
                  rows={3}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden"
                />
              </div>

              {/* Pricing & Rental Matrix */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="font-bold text-teal-400">Commercial &amp; Rental Tiers</div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      value={formData.purchase?.mrp || 0}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          purchase: { ...formData.purchase!, mrp: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Sale Price (₹)</label>
                    <input
                      type="number"
                      value={formData.purchase?.salePrice || 0}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          purchase: { ...formData.purchase!, salePrice: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Monthly Rent (₹)</label>
                    <input
                      type="number"
                      value={formData.rental?.monthly || 0}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          rental: { ...formData.rental!, monthly: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-teal-400 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Security Deposit (₹)</label>
                    <input
                      type="number"
                      value={formData.rental?.securityDeposit || 0}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          rental: { ...formData.rental!, securityDeposit: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Physical Stock</label>
                    <input
                      type="number"
                      value={formData.inventory?.quantity || 0}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          inventory: { ...formData.inventory!, quantity: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1">Low Stock Warning</label>
                    <input
                      type="number"
                      value={formData.inventory?.lowStockThreshold || 2}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          inventory: { ...formData.inventory!, lowStockThreshold: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Specifications Key-Value Editor */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="font-bold text-slate-300">Technical Specifications</div>
                <div className="space-y-2">
                  {(formData.specifications || []).map((spec) => (
                    <div key={spec.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900 text-xs">
                      <span className="font-semibold text-slate-300">{spec.name}:</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white">{spec.value}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSpec(spec.id)}
                          className="text-rose-400 hover:text-rose-300 p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="Spec Name (e.g. Dimensions)"
                    value={newSpecKey}
                    onChange={(e) => setNewSpecKey(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 210 x 98 x 50 cm)"
                    value={newSpecVal}
                    onChange={(e) => setNewSpecVal(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddSpec}
                    className="px-3 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-bold"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
