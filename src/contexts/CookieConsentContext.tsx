import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  readCookieConsent,
  saveCookieConsent,
  type CookieConsentPreferences,
} from '../utils/privacyStorage';

interface CookieConsentContextValue {
  preferences: CookieConsentPreferences | null;
  isBannerVisible: boolean;
  isSettingsOpen: boolean;
  acceptAll: () => void;
  rejectAllCookies: () => void;
  saveSettings: (functional: boolean) => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | undefined>(undefined);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<CookieConsentPreferences | null>(() => readCookieConsent());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const applyPreferences = (functional: boolean) => {
    const saved = saveCookieConsent(functional);
    setPreferences(saved);
    setIsSettingsOpen(false);
  };

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      preferences,
      isBannerVisible: !preferences,
      isSettingsOpen,
      acceptAll: () => applyPreferences(true),
      rejectAllCookies: () => applyPreferences(false),
      saveSettings: applyPreferences,
      openSettings: () => setIsSettingsOpen(true),
      closeSettings: () => setIsSettingsOpen(false),
    }),
    [isSettingsOpen, preferences],
  );

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
    </CookieConsentContext.Provider>
  );
}

export const useCookieConsent = () => {
  const context = useContext(CookieConsentContext);
  if (!context) {
    throw new Error('useCookieConsent must be used within CookieConsentProvider');
  }
  return context;
};
