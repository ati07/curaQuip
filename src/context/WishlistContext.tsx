'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product } from '@/types';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

/** Union of guest (local) and account (server) wishlist product ids. */
const mergeWishlists = (local: string[], server: string[]): string[] =>
  Array.from(new Set([...server, ...local]));

interface WishlistContextType {
  wishlist: string[]; // product IDs
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('curaquip_wishlist');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });
  const { showToast } = useToast();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    try {
      localStorage.setItem('curaquip_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  // ---- Account-linked persistence (mirrors CartContext) ----
  const wishlistRef = useRef(wishlist);
  useEffect(() => {
    wishlistRef.current = wishlist;
  }, [wishlist]);

  const loadedUserRef = useRef<string | null>(null);
  const syncReadyRef = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate/merge on sign-in; clear on sign-out.
  useEffect(() => {
    if (authLoading) return;
    const uid = user?.id ?? null;
    if (uid === loadedUserRef.current) return;
    const prevUid = loadedUserRef.current;
    loadedUserRef.current = uid;

    if (uid) {
      syncReadyRef.current = false;
      (async () => {
        let server: string[] = [];
        try {
          const res = await fetch('/api/wishlist', { cache: 'no-store' });
          if (res.ok) server = (await res.json()).ids ?? [];
        } catch {
          // fall back to local
        }
        const next = prevUid === null ? mergeWishlists(wishlistRef.current, server) : server;
        setWishlist(next);
        try {
          await fetch('/api/wishlist', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: next }),
          });
        } catch {
          // best-effort
        }
        syncReadyRef.current = true;
      })();
    } else if (prevUid) {
      syncReadyRef.current = false;
      setWishlist([]);
      try {
        localStorage.removeItem('curaquip_wishlist');
      } catch {
        // ignore
      }
    }
  }, [user?.id, authLoading]);

  // Debounced write-through for signed-in users.
  useEffect(() => {
    if (!user || !syncReadyRef.current) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      fetch('/api/wishlist', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: wishlist }),
      }).catch(() => {});
    }, 600);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [wishlist, user]);

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast(`Removed "${product.name}" from wishlist`, 'info');
        return prev.filter((id) => id !== product.id);
      } else {
        showToast(`Saved "${product.name}" to wishlist`, 'success');
        return [...prev, product.id];
      }
    });
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  const clearWishlist = () => setWishlist([]);

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist, clearWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within WishlistProvider');
  return context;
}
