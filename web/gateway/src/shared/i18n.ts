/** The sites' interface language: @nl/ui's provider and hook for messages.ts. */

import { createI18n } from "@nl/ui/i18n";
import { catalogs } from "./messages";

export const { I18nProvider, useI18n } = createI18n(catalogs);
