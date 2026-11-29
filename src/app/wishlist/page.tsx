'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { Product } from '@/types';
import { ProductService } from '@/services';
import {
  Heart,
  Trash2,
  ShoppingCart,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
} from 'lucide-react';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const all = await ProductService.getAll();
      const saved = all.filter((p) => wishlist.includes(p.id));
      setProducts(saved);
      setLoading(false);
    }
    load();
  }, [wishlist]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/" className="hover:text-teal-700">Home</Link>
              <span>/</span>
              <span className="font-semibold text-slate-900">Saved Equipment</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Heart className="w-6 h-6 text-rose-600 fill-rose-600" />
              Saved Equipment Wishlist ({products.length})
            </h1>
          </div>

          {products.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-rose-200 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All Saved
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-md mx-auto my-12 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Your wishlist is empty</h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Save medical equipment models here to review later or consult with your treating physician.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
            >
              Explore Equipment Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => {
              const primaryImg = product.images.find((i) => i.isPrimary) || product.images[0];
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 mb-3">
                      <Image
                        src={primaryImg?.url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=400&q=80'}
                        alt={product.name}
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-rose-600 shadow-sm hover:bg-white transition-colors"
                        title="Remove from saved"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-[11px] font-bold text-teal-800 uppercase mb-1">
                      {product.brand}
                    </div>

                    <Link
                      href={`/product/${product.slug}`}
                      className="font-bold text-sm text-slate-900 hover:text-teal-700 line-clamp-2 mb-2"
                    >
                      {product.name}
                    </Link>

                    <div className="flex items-center gap-1 text-xs text-amber-500 mb-3">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="font-bold text-slate-800">{product.rating.toFixed(1)}</span>
                      <span className="text-slate-400">({product.reviewsCount})</span>
                    </div>

                    <div className="space-y-1 text-xs py-2 border-t border-slate-100 mb-3">
                      {product.rental.enabled && (
                        <div className="flex justify-between text-teal-800 font-semibold">
                          <span>Monthly Rent:</span>
                          <span>₹{(product.rental.monthly || 2500).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {product.purchase.enabled && (
                        <div className="flex justify-between text-slate-900 font-bold">
                          <span>Buy Price:</span>
                          <span>₹{product.purchase.salePrice.toLocaleString('en-IN')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {product.rental.enabled && (
                      <button
                        type="button"
                        onClick={() => addToCart(product, 'rent', 'monthly', 1, 'wishlist')}
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors flex items-center justify-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Rent Now
                      </button>
                    )}
                    {product.purchase.enabled && (
                      <button
                        type="button"
                        onClick={() => addToCart(product, 'buy', undefined, 1, 'wishlist')}
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors flex items-center justify-center gap-1"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" /> Buy Equipment
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
