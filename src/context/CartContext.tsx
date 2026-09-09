'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product, RentalDuration } from '@/types';
import { useToast } from './ToastContext';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, orderType: 'buy' | 'rent', rentalDuration?: RentalDuration, quantity?: number) => void;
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

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('curaquip_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const addToCart = (
    product: Product,
    orderType: 'buy' | 'rent',
    rentalDuration: RentalDuration = 'monthly',
    quantity: number = 1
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
    if (trimmed === 'CURA500' && subtotal >= 4000) {
      setAppliedCoupon({ code: 'CURA500', discount: 500 });
      showToast('Coupon CURA500 applied! ₹500 discount saved.', 'success');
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
  const deliveryFee = subtotal > 2000 || cart.length === 0 ? 0 : 150;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Math.round(taxableAmount * 0.12); // 12% GST
  const total = Math.max(0, taxableAmount + deliveryFee + tax);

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
