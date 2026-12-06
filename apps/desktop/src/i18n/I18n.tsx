/**
 * The desktop windows' interface language: the provider and hook that
 * @nl/ui/i18n makes for this app's catalogs (messages.ts). How the locale is
 * chosen and kept is described there.
 */

import { createI18n } from "@nl/ui/i18n";
import { catalogs } from "./messages";

export { LOCALE_KEY, localeFor, storedLocale } from "@nl/ui/i18n";

export const { I18nProvider, useI18n } = createI18n(catalogs);
