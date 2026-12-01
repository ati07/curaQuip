'use client';

import React from 'react';
import { ToastProvider } from './ToastContext';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { WishlistProvider } from './WishlistContext';
import { SettingsProvider } from './SettingsContext';
import { CallbackPopupProvider } from './CallbackPopupContext';
import CallbackPopup from '@/components/ui/CallbackPopup';
import type { SiteSettings, MarqueeItem } from '@/types';

interface AppProvidersProps {
  children: React.ReactNode;
  initialSettings?: SiteSettings | null;
  initialMarqueeItems?: MarqueeItem[];
}

export function AppProviders({ children, initialSettings, initialMarqueeItems }: AppProvidersProps) {
  return (
    <SettingsProvider initialSettings={initialSettings} initialMarqueeItems={initialMarqueeItems}>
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
