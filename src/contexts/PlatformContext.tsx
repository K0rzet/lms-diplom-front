import { createContext, useContext, useMemo, type ReactNode } from 'react';

interface PlatformContextValue {
  isTauri: boolean;
  isMobileApp: boolean;
  isOtaMode: boolean;
  apiBaseUrl: string;
  uploadsBaseUrl: string;
}

const detectTauri = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

const detectOta = (): boolean =>
  detectTauri() && window.location.protocol !== 'tauri:' && window.location.protocol !== 'https:';

const PlatformContext = createContext<PlatformContextValue>({
  isTauri: false,
  isMobileApp: false,
  isOtaMode: false,
  apiBaseUrl: '/api',
  uploadsBaseUrl: '',
});

export const PlatformProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const value = useMemo<PlatformContextValue>(() => {
    const isTauri = detectTauri();
    const isOta = detectOta();

    const serverUrl = isTauri
      ? (import.meta.env.VITE_API_SERVER || 'https://vkr-api.ilyacode.ru')
      : '';

    const apiBase = isOta
      ? window.location.origin
      : isTauri ? serverUrl : '/api';

    const uploadsBase = isOta
      ? window.location.origin
      : isTauri ? serverUrl : '';

    return {
      isTauri,
      isMobileApp: isTauri,
      isOtaMode: isOta,
      apiBaseUrl: apiBase,
      uploadsBaseUrl: uploadsBase,
    };
  }, []);

  return (
    <PlatformContext.Provider value={value}>
      {children}
    </PlatformContext.Provider>
  );
};

export const usePlatform = () => useContext(PlatformContext);
