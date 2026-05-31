import { COOKIE_CONSENT_VERSION } from '../config/privacy';

export const COOKIE_CONSENT_STORAGE_KEY = 'focusuma_cookie_consent';
export const PRIVACY_PREFERENCES_CHANGED_EVENT = 'focusuma-privacy-preferences-changed';

export interface CookieConsentPreferences {
  version: string;
  updatedAt: string;
  necessary: true;
  functional: boolean;
  analytics: false;
  marketing: false;
}

const isBrowser = () => typeof window !== 'undefined';

const FUNCTIONAL_STORAGE_KEYS = [
  'theme',
  'themePreference',
  'create-course-ai-draft-v1',
  'my-tests-ai-create-draft-v1',
];

const FUNCTIONAL_STORAGE_PREFIXES = [
  'course-details-ai-draft-v1-',
  'lesson-content-ai-draft-v1-',
  'test-ai-check-v1-',
  'test-ai-recommendations-v1-',
  'test-questions-ai-draft-v1-',
];

export const clearDocumentCookies = (): void => {
  if (!isBrowser() || !document.cookie) return;

  const host = window.location.hostname;
  const hostParts = host.split('.').filter(Boolean);
  const domainCandidates = [
    '',
    host,
    `.${host}`,
    ...hostParts.map((_, index) => `.${hostParts.slice(index).join('.')}`),
  ];
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const pathCandidates = [
    '/',
    ...pathParts.map((_, index) => `/${pathParts.slice(0, index + 1).join('/')}`),
  ];
  const expires = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';

  document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0]?.trim())
    .filter((name): name is string => Boolean(name))
    .forEach((name) => {
      domainCandidates.forEach((domain) => {
        pathCandidates.forEach((path) => {
          const domainPart = domain ? `; domain=${domain}` : '';
          document.cookie = `${name}=; ${expires}; path=${path}${domainPart}; SameSite=Lax`;
        });
      });
    });
};

const clearFunctionalStorage = (): void => {
  if (!isBrowser()) return;

  FUNCTIONAL_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
  Object.keys(window.localStorage)
    .filter((key) => FUNCTIONAL_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix)))
    .forEach((key) => window.localStorage.removeItem(key));
};

const safeParse = (value: string | null): CookieConsentPreferences | null => {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<CookieConsentPreferences>;
    if (parsed.version !== COOKIE_CONSENT_VERSION || parsed.necessary !== true) {
      return null;
    }
    return {
      version: COOKIE_CONSENT_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      necessary: true,
      functional: Boolean(parsed.functional),
      analytics: false,
      marketing: false,
    };
  } catch {
    return null;
  }
};

export const readCookieConsent = (): CookieConsentPreferences | null => {
  if (!isBrowser()) return null;
  return safeParse(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
};

export const saveCookieConsent = (functional: boolean): CookieConsentPreferences => {
  const preferences: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
    necessary: true,
    functional,
    analytics: false,
    marketing: false,
  };

  if (isBrowser()) {
    clearDocumentCookies();
    if (!functional) {
      clearFunctionalStorage();
    }
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(preferences));
    window.dispatchEvent(new CustomEvent(PRIVACY_PREFERENCES_CHANGED_EVENT, { detail: preferences }));
  }

  return preferences;
};

export const hasFunctionalStorageConsent = () => readCookieConsent()?.functional === true;

export const functionalStorage = {
  getItem(key: string): string | null {
    if (!isBrowser() || !hasFunctionalStorageConsent()) return null;
    return window.localStorage.getItem(key);
  },
  setItem(key: string, value: string): void {
    if (!isBrowser() || !hasFunctionalStorageConsent()) return;
    window.localStorage.setItem(key, value);
  },
  removeItem(key: string): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(key);
  },
};

const AUTH_TOKEN_KEY = 'access_token';
const AUTH_USER_KEY = 'user';

const readLegacyAuthValue = (key: string) => {
  if (!isBrowser()) return null;
  const legacy = window.localStorage.getItem(key);
  if (legacy) {
    window.sessionStorage.setItem(key, legacy);
    window.localStorage.removeItem(key);
  }
  return legacy;
};

export const authStorage = {
  getToken(): string | null {
    if (!isBrowser()) return null;
    return window.sessionStorage.getItem(AUTH_TOKEN_KEY) || readLegacyAuthValue(AUTH_TOKEN_KEY);
  },
  getUser(): string | null {
    if (!isBrowser()) return null;
    return window.sessionStorage.getItem(AUTH_USER_KEY) || readLegacyAuthValue(AUTH_USER_KEY);
  },
  set(token: string, userJson: string): void {
    if (!isBrowser()) return;
    window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    window.sessionStorage.setItem(AUTH_USER_KEY, userJson);
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  },
  clear(): void {
    if (!isBrowser()) return;
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    window.sessionStorage.removeItem(AUTH_USER_KEY);
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  },
};
