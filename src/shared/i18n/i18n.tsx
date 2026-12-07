import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { enUS, type Messages } from './enUS';
import { ruRU } from './ruRU';

// Locales with message trees on the frontend. The API accepts a wider allowlist
// (deDE, frFR, ...); when such a locale gains a tree it joins this record.
export const messagesByLocale = { enUS, ruRU } as const;
export type Locale = keyof typeof messagesByLocale;
export const defaultLocale: Locale = 'enUS';

// BCP 47 tags for the Intl formatters. The locale keys follow the API's `?locale=`
// names; the browser formatters want tags, so every Intl call goes through here.
export const intlTag: Record<Locale, string> = {
  enUS: 'en-US',
  ruRU: 'ru-RU',
};

// Shares the API's `?locale=` name space for the locales we actually support.
export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in messagesByLocale;
}

// Replaces {key} placeholders; values are stringified.
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  ui: Messages;
}

const STORAGE_KEY = 'acore-web.locale';

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : defaultLocale;
  } catch {
    // Storage may be unavailable (private mode); the default locale is fine.
    return defaultLocale;
  }
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: defaultLocale,
  setLocale: () => undefined,
  ui: enUS,
});

export function LocaleProvider({ children }: { children: ReactNode }): ReactNode {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Non-persistent switch is acceptable; the component state still updates.
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, ui: messagesByLocale[locale] }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

// useLocale gives the locale (to pass as `?locale=`) and the message tree.
export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
