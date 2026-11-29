'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem, Product, RentalDuration } from '@/types';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { gaEvent } from '@/lib/analytics';

/**
 * Merge a guest (local) cart into the account's server cart. Union by item id;
 * for an item present in both, keep the larger quantity (avoids doubling when
 * the same session's cart was already persisted). Server order is preserved,
 * guest-only items are appended.
 */
function mergeCarts(local: CartItem[], server: CartItem[]): CartItem[] {
  const byId = new Map<string, CartItem>();
  for (const item of server) byId.set(item.id, { ...item });
  for (const item of local) {
    const existing = byId.get(item.id);
    if (existing) existing.quantity = Math.max(existing.quantity, item.quantity);
    else byId.set(item.id, { ...item });
  }
  return Array.from(byId.values());
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, orderType: 'buy' | 'rent', rentalDuration?: RentalDuration, quantity?: number, source?: string) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
  couponCode: string;
  appliedCoupon: { code: string; discount: number } | null;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('curaquip_cart');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });
  const [couponCode, setCouponCode] = useState<string>('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const { showToast } = useToast();
  const { user, loading: authLoading } = useAuth();

  // Save to localStorage (guest cache + optimistic offline copy for signed-in users)
  useEffect(() => {
    try {
      localStorage.setItem('curaquip_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // ---- Account-linked persistence ----
  // Latest cart snapshot, readable inside effects without re-subscribing to `cart`.
  const cartRef = useRef(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  // Tracks the user whose cart is currently loaded, so we only hydrate on change.
  const loadedUserRef = useRef<string | null>(null);
  // Gate server writes until the account cart has been hydrated/merged.
  const syncReadyRef = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate from (and merge into) the server cart on sign-in; clear on sign-out.
  useEffect(() => {
    if (authLoading) return;
    const uid = user?.id ?? null;
    if (uid === loadedUserRef.current) return;
    const prevUid = loadedUserRef.current;
    loadedUserRef.current = uid;

    if (uid) {
      syncReadyRef.current = false;
      (async () => {
        let server: CartItem[] = [];
        try {
          const res = await fetch('/api/cart', { cache: 'no-store' });
          if (res.ok) server = (await res.json()).items ?? [];
        } catch {
          // offline / not signed in — fall back to local cart
        }
        // Fold the guest cart in only when coming from a signed-out session;
        // when switching accounts, adopt the incoming user's server cart as-is.
        const next = prevUid === null ? mergeCarts(cartRef.current, server) : server;
        setCart(next);
        try {
          await fetch('/api/cart', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: next }),
          });
        } catch {
          // best-effort; ongoing edits will retry via the sync effect
        }
        syncReadyRef.current = true;
      })();
    } else if (prevUid) {
      // Signed out: drop the in-memory cart so the next user on this device
      // doesn't inherit it. The server copy is retained for their return.
      syncReadyRef.current = false;
      setCart([]);
      setAppliedCoupon(null);
      setCouponCode('');
      try {
        localStorage.removeItem('curaquip_cart');
      } catch {
        // ignore
      }
    }
  }, [user?.id, authLoading]);

  // Debounced write-through of cart edits to the server (signed-in users only).
  useEffect(() => {
    if (!user || !syncReadyRef.current) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart }),
      }).catch(() => {});
    }, 600);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [cart, user]);

  const addToCart = (
    product: Product,
    orderType: 'buy' | 'rent',
    rentalDuration: RentalDuration = 'monthly',
    quantity: number = 1,
    source?: string
  ) => {
    let unitPrice = 0;
    if (orderType === 'buy') {
      unitPrice = product.purchase.salePrice || product.purchase.mrp;
    } else {
      unitPrice = product.rental[rentalDuration] || product.rental.monthly || 5000;
    }

    const cartItemId = `${product.id}-${orderType}-${orderType === 'rent' ? rentalDuration : 'buy'}`;

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === cartItemId);
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx].quantity += quantity;
        return updated;
      } else {
        return [
          ...prev,
          {
            id: cartItemId,
            productId: product.id,
            product,
            orderType,
            rentalDuration: orderType === 'rent' ? rentalDuration : undefined,
            quantity,
            unitPrice,
          },
        ];
      }
    });

    gaEvent('add_to_cart', {
      currency: 'INR',
      value: unitPrice * quantity,
      order_type: orderType,
      rental_duration: orderType === 'rent' ? rentalDuration : undefined,
      source: source ?? 'unknown',
      user_id: user?.id ?? undefined,
      items: [{ item_id: product.id, item_name: product.name, item_brand: product.brand, item_category: product.categoryId, price: unitPrice, quantity }],
    });

    const actionText = orderType === 'rent' ? `Rental (${rentalDuration}) added to cart` : 'Added to cart';
    showToast(`${product.name}: ${actionText}`, 'success');
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== itemId));
    showToast('Item removed from cart', 'info');
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const applyCoupon = (code: string): boolean => {
    const trimmed = code.trim().toUpperCase();
    if (trimmed === 'ZIME500' && subtotal >= 4000) {
      setAppliedCoupon({ code: 'ZIME500', discount: 500 });
      showToast('Coupon ZIME500 applied! ₹500 discount saved.', 'success');
      return true;
    } else if (trimmed === 'RENTAL10' && subtotal >= 8000) {
      const discountVal = Math.round(subtotal * 0.1);
      setAppliedCoupon({ code: 'RENTAL10', discount: discountVal });
      showToast(`Coupon RENTAL10 applied! 10% (₹${discountVal}) discount saved.`, 'success');
      return true;
    } else {
      showToast('Invalid coupon or minimum order value not met.', 'error');
      return false;
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    showToast('Coupon removed.', 'info');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = 0;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = 0; // prices are GST-inclusive
  const total = Math.max(0, taxableAmount);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        subtotal,
        deliveryFee,
        discount,
        tax,
        total,
        couponCode,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
