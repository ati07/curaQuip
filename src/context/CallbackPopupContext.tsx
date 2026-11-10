'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

interface CallbackPopupContextValue {
  isOpen: boolean;
  openPopup: () => void;
  closePopup: () => void;
}

const CallbackPopupContext = createContext<CallbackPopupContextValue>({
  isOpen: false,
  openPopup: () => {},
  closePopup: () => {},
});

export function CallbackPopupProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openPopup = useCallback(() => setIsOpen(true), []);
  const closePopup = useCallback(() => setIsOpen(false), []);

  return (
    <CallbackPopupContext.Provider value={{ isOpen, openPopup, closePopup }}>
      {children}
    </CallbackPopupContext.Provider>
  );
}

export function useCallbackPopup() {
  return useContext(CallbackPopupContext);
}
