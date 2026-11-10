'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SiteSettings } from '@/types';

interface SettingsContextValue {
  settings: SiteSettings | null;
}

const SettingsContext = createContext<SettingsContextValue>({ settings: null });

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => null);
  }, []);

  return <SettingsContext.Provider value={{ settings }}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
