import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

type Theme = 'light' | 'dark';
type ThemePreference = 'system' | Theme;

interface ThemeQueryContextValue {
  theme: Theme;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
}

const THEME_PARAM = 'theme';
const THEME_STORAGE_KEY = 'themePreference';
const LEGACY_THEME_STORAGE_KEY = 'theme';
const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

const ThemeQueryContext = createContext<ThemeQueryContextValue>({
  theme: 'dark',
  themePreference: DEFAULT_THEME_PREFERENCE,
  setThemePreference: () => {},
});

const isTheme = (value: string | null): value is Theme => value === 'light' || value === 'dark';
const isThemePreference = (value: string | null): value is ThemePreference =>
  value === 'system' || isTheme(value);

const getSystemTheme = (): Theme => {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};

const getStoredThemePreference = (): ThemePreference => {
  if (typeof window === 'undefined') return DEFAULT_THEME_PREFERENCE;
  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return isThemePreference(storedTheme) ? storedTheme : DEFAULT_THEME_PREFERENCE;
};

export function ThemeQueryProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    const queryTheme = new URLSearchParams(location.search).get(THEME_PARAM);
    return isThemePreference(queryTheme) ? queryTheme : getStoredThemePreference();
  });

  const theme = useMemo<Theme>(() => {
    const queryTheme = new URLSearchParams(location.search).get(THEME_PARAM);
    const preference = isThemePreference(queryTheme) ? queryTheme : themePreference;
    return preference === 'system' ? systemTheme : preference;
  }, [location.search, systemTheme, themePreference]);

  const setThemePreference = (preference: ThemePreference) => {
    setThemePreferenceState(preference);
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);

    const params = new URLSearchParams(location.search);
    params.delete(THEME_PARAM);
    navigate(
      {
        pathname: location.pathname,
        search: params.toString(),
        hash: location.hash,
      },
      { replace: true },
    );
  };

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!media) return;

    const handleChange = () => setSystemTheme(getSystemTheme());
    handleChange();
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
  }, [theme]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryTheme = params.get(THEME_PARAM);

    if (!isThemePreference(queryTheme)) return;

    setThemePreferenceState(queryTheme);
    window.localStorage.setItem(THEME_STORAGE_KEY, queryTheme);
  }, [location.search]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      link.href = `${url.pathname}${url.search}${url.hash}`;
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  const value = useMemo(
    () => ({ theme, themePreference, setThemePreference }),
    [theme, themePreference],
  );

  return <ThemeQueryContext.Provider value={value}>{children}</ThemeQueryContext.Provider>;
}

export const useThemeQuery = () => useContext(ThemeQueryContext);
