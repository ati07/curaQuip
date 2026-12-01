'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SiteSettings, MarqueeItem } from '@/types';

interface SettingsContextValue {
  settings: SiteSettings | null;
  marqueeItems: MarqueeItem[];
}

const SettingsContext = createContext<SettingsContextValue>({ settings: null, marqueeItems: [] });

export function SettingsProvider({
  children,
  initialSettings,
  initialMarqueeItems,
}: {
  children: React.ReactNode;
  initialSettings?: SiteSettings | null;
  initialMarqueeItems?: MarqueeItem[];
}) {
  const [settings, setSettings] = useState<SiteSettings | null>(initialSettings ?? null);
  const [marqueeItems] = useState<MarqueeItem[]>(initialMarqueeItems ?? []);

  // Skip the client-side refetch if the layout already provided fresh SSR data.
  useEffect(() => {
    if (initialSettings !== undefined) return;
    fetch('/api/settings')
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SettingsContext.Provider value={{ settings, marqueeItems }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
