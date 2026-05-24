import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

type Theme = 'light' | 'dark';

interface ThemeQueryContextValue {
  theme: Theme;
}

const THEME_PARAM = 'theme';
const THEME_STORAGE_KEY = 'theme';
const DEFAULT_THEME: Theme = 'dark';

const ThemeQueryContext = createContext<ThemeQueryContextValue>({ theme: DEFAULT_THEME });

const isTheme = (value: string | null): value is Theme => value === 'light' || value === 'dark';

const getStoredTheme = (): Theme => {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return isTheme(storedTheme) ? storedTheme : DEFAULT_THEME;
};

export function ThemeQueryProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const theme = useMemo<Theme>(() => {
    const queryTheme = new URLSearchParams(location.search).get(THEME_PARAM);
    return isTheme(queryTheme) ? queryTheme : getStoredTheme();
  }, [location.search]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryTheme = params.get(THEME_PARAM);

    if (!queryTheme || queryTheme === theme) return;

    params.set(THEME_PARAM, theme);
    navigate(
      {
        pathname: location.pathname,
        search: params.toString(),
        hash: location.hash,
      },
      { replace: true },
    );
  }, [location.hash, location.pathname, location.search, navigate, theme]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      url.searchParams.set(THEME_PARAM, theme);
      link.href = `${url.pathname}${url.search}${url.hash}`;
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [theme]);

  const value = useMemo(() => ({ theme }), [theme]);

  return <ThemeQueryContext.Provider value={value}>{children}</ThemeQueryContext.Provider>;
}

export const useThemeQuery = () => useContext(ThemeQueryContext);
