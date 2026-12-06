/**
 * The interface language, shared by every NL web UI: a React context holding
 * the current locale and its catalog of texts. Each app keeps its own
 * catalogs (the desktop's in apps/desktop/src/i18n/messages.ts, the gateway
 * sites' in web/gateway) and makes its provider and hook with `createI18n`.
 *
 * The locale is the one the user chose, kept in local storage (UI design
 * note, section 13: preferences are local to each device). Until the user
 * chooses, it follows the system language: Chinese for any `zh` variant,
 * English otherwise. The root element's `lang` attribute follows the locale,
 * which makes browsers pick Chinese glyph shapes for Han characters and
 * helps screen readers pronounce the text.
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** The interface languages of NL (product rule 10). */
export type Locale = "en" | "zh-CN";

export const LOCALES: readonly Locale[] = ["en", "zh-CN"];

/** Where the chosen locale is kept. */
export const LOCALE_KEY = "nl.locale";

/** The locale matching a BCP 47 language tag such as `navigator.language`. */
export function localeFor(language: string | undefined): Locale {
  return language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

/** The locale the user chose earlier, if the stored value is one. */
export function storedLocale(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): Locale | undefined {
  const value = storage?.getItem(LOCALE_KEY);
  return value === "en" || value === "zh-CN" ? value : undefined;
}

export interface I18n<Messages> {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
}

/** A provider and a hook for one app's catalogs, one catalog per locale. */
export function createI18n<Messages>(catalogs: Record<Locale, Messages>) {
  const Context = createContext<I18n<Messages> | null>(null);

  function I18nProvider({ initial, children }: { initial?: Locale; children: ReactNode }) {
    const [locale, setLocale] = useState<Locale>(() => initial ?? storedLocale() ?? localeFor(globalThis.navigator?.language));
    useEffect(() => {
      document.documentElement.lang = locale;
    }, [locale]);
    const value = useMemo(
      () => ({
        locale,
        t: catalogs[locale],
        setLocale: (next: Locale) => {
          globalThis.localStorage?.setItem(LOCALE_KEY, next);
          setLocale(next);
        },
      }),
      [locale],
    );
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  function useI18n(): I18n<Messages> {
    const i18n = useContext(Context);
    if (!i18n) throw new Error("useI18n needs an I18nProvider above it");
    return i18n;
  }

  return { I18nProvider, useI18n };
}
