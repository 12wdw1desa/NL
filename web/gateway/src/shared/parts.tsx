/**
 * Pieces both sites build their screens from: the brand mark, the language
 * choice, labeled fields, dialogs, and the screen frame. Buttons, switches,
 * and menus come from @nl/ui, as in the desktop windows.
 */

import { Dialog as RadixDialog } from "radix-ui";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Button } from "@nl/ui/Button";
import { LOCALES, type Locale } from "@nl/ui/i18n";
import { useI18n } from "./i18n";
import styles from "./Page.module.css";

/** NL's mark: the default avatar, a ball, beside the name and the site's own label. */
export function Brand({ site }: { site?: string }) {
  const { t } = useI18n();
  return (
    <span className={styles.brand}>
      <span className={styles.ball} aria-hidden>
        <i />
        <i />
      </span>
      <span>{t.common.nl}</span>
      {site && <span className={styles.site}>{site}</span>}
    </span>
  );
}

/** Marks a screen whose data is scripted: nothing on it is real yet. */
export function DemoBadge() {
  const { t } = useI18n();
  return <span className={styles.demo}>{t.common.demo}</span>;
}

export function LanguageSelect() {
  const { t, locale, setLocale } = useI18n();
  return (
    <select className={styles.select} aria-label={t.common.language} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
      {LOCALES.map((option) => (
        <option key={option} value={option}>
          {t.common.languages[option]}
        </option>
      ))}
    </select>
  );
}

/** A text field with its label above it, and an optional hint below. */
export function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={styles.input} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

/** A multi-line text field with its label above it. */
export function TextArea({ label, hint, value, onChange }: { label: string; hint?: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className={styles.textarea} rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

/**
 * A small dialog over the dimmed page, for a form or a confirmation. It
 * closes on Esc, on Cancel, and on a click outside; `onSubmit` runs when its
 * form submits, and the dialog closes when that resolves, unless it resolves
 * to false, for a dialog that goes on to show a result.
 */
export function Dialog({
  title,
  description,
  children,
  submit,
  danger = false,
  disabled = false,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  /** The submit button's text; with none, the dialog only has Close. */
  submit?: string;
  danger?: boolean;
  disabled?: boolean;
  onSubmit?: () => Promise<void | false> | void | false;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <RadixDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content className={styles.dialog} aria-describedby={undefined}>
          <RadixDialog.Title className={styles.dialogTitle}>{title}</RadixDialog.Title>
          <form
            className={styles.form}
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                if ((await onSubmit?.()) !== false) onClose();
              } finally {
                setBusy(false);
              }
            }}
          >
            {description && <RadixDialog.Description className={styles.hint}>{description}</RadixDialog.Description>}
            {children}
            <div className={styles.dialogButtons}>
              <RadixDialog.Close asChild>
                <Button variant="ghost">{submit ? t.common.cancel : t.common.close}</Button>
              </RadixDialog.Close>
              {submit && (
                <Button type="submit" variant={danger ? "danger" : "primary"} disabled={disabled || busy}>
                  {submit}
                </Button>
              )}
            </div>
          </form>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** A titled group of rows on a screen. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.section} aria-label={title}>
      <div className={styles.sectionTop}>
        <h2 className={styles.heading}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A screen's title, its one-line intro, and the preview badge. */
export function ScreenTop({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) {
  return (
    <header className={styles.top}>
      <div className={styles.topText}>
        <h1 className={styles.title}>{title}</h1>
        {intro && <p className={styles.intro}>{intro}</p>}
        <DemoBadge />
      </div>
      {action}
    </header>
  );
}

export function Loading() {
  const { t } = useI18n();
  return (
    <div className={styles.column}>
      <p className={styles.loading} role="status">
        {t.common.loading}
      </p>
    </div>
  );
}
