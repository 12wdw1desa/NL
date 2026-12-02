/** Small pieces the demonstration screens share. */

import { useI18n } from "../i18n/I18n";
import styles from "./Screen.module.css";

/** Marks a screen whose data is scripted: nothing on it is real yet. */
export function DemoBadge() {
  const { t } = useI18n();
  return <span className={styles.demo}>{t.screens.demo}</span>;
}

/** A number with the locale's grouping, such as 1,420,300. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** A large token count, shortened: 3.1M, 402K. */
export function formatTokens(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
