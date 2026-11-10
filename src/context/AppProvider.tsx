'use client';

import React from 'react';
import { ToastProvider } from './ToastContext';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { WishlistProvider } from './WishlistContext';
import { SettingsProvider } from './SettingsContext';
import { CallbackPopupProvider } from './CallbackPopupContext';
import CallbackPopup from '@/components/ui/CallbackPopup';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SettingsProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <CallbackPopupProvider>
                {children}
                <CallbackPopup />
              </CallbackPopupProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </SettingsProvider>
  );
}
