/**
 * Compliance (UI design note, section 8): the break reminder interval,
 * whether minors' mode is offered, crisis resources and the AI disclosure in
 * each language, and links to the terms and the privacy policy. The apps
 * read these from the gateway; nothing here reaches into conversations.
 */

import { useState } from "react";
import { Button } from "@nl/ui/Button";
import { Switch } from "@nl/ui/Switch";
import { LOCALES } from "@nl/ui/i18n";
import type { AdminGateway, Compliance } from "../shared/gateway";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Field, Loading, ScreenTop, Section, TextArea } from "../shared/parts";
import page from "../shared/Page.module.css";

const BREAKS = [0, 60, 120, 180] as const;

export function ComplianceScreen({ gateway }: { gateway: AdminGateway }) {
  const { t } = useI18n();
  const texts = t.admin.compliance;
  const { data, reload } = useLoad(() => gateway.compliance());
  // The form as edited; null until the first edit. It stays after saving, so that the saved values show while the gateway reloads.
  const [draft, setDraft] = useState<Compliance | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!data) return <Loading />;
  const value = draft ?? data;
  const change = (patch: Partial<Compliance>) => {
    setDraft({ ...value, ...patch });
    setDirty(true);
    setSaved(false);
  };

  return (
    <main className={page.column}>
      <ScreenTop title={t.admin.nav.compliance} intro={texts.intro} />
      <form
        className={page.form}
        onSubmit={async (event) => {
          event.preventDefault();
          await gateway.setCompliance(value);
          setDirty(false);
          setSaved(true);
          reload();
        }}
      >
        <Section title={texts.breaks}>
          <div className={page.panel}>
            <label className={page.field}>
              <span className={page.hint}>{texts.breaksHint}</span>
              <select
                className={page.input}
                aria-label={texts.breaks}
                value={value.breakMinutes}
                onChange={(event) => change({ breakMinutes: Number(event.target.value) })}
              >
                {BREAKS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {texts.breakOptions[minutes]}
                  </option>
                ))}
              </select>
            </label>
            <Switch label={texts.minors} checked={value.minorsMode} onChange={(minorsMode) => change({ minorsMode })} />
            <p className={page.hint}>{texts.minorsHint}</p>
          </div>
        </Section>

        <Section title={texts.crisis}>
          <div className={page.panel}>
            <p className={page.hint}>{texts.crisisHint}</p>
            {LOCALES.map((locale) => (
              <TextArea
                key={locale}
                label={t.common.languages[locale]}
                value={value.crisis[locale]}
                onChange={(text) => change({ crisis: { ...value.crisis, [locale]: text } })}
              />
            ))}
          </div>
        </Section>

        <Section title={texts.disclosure}>
          <div className={page.panel}>
            <p className={page.hint}>{texts.disclosureHint}</p>
            {LOCALES.map((locale) => (
              <TextArea
                key={locale}
                label={t.common.languages[locale]}
                value={value.disclosure[locale]}
                onChange={(text) => change({ disclosure: { ...value.disclosure, [locale]: text } })}
              />
            ))}
          </div>
        </Section>

        <Section title={texts.links}>
          <div className={page.panel}>
            <Field label={texts.termsUrl} type="url" value={value.termsUrl} onChange={(event) => change({ termsUrl: event.target.value })} />
            <Field label={texts.privacyUrl} type="url" value={value.privacyUrl} onChange={(event) => change({ privacyUrl: event.target.value })} />
          </div>
        </Section>

        <div className={page.buttons}>
          <Button type="submit" variant="primary" disabled={!dirty}>
            {t.common.save}
          </Button>
          <span className={page.hint} role="status">
            {saved ? t.common.saved : ""}
          </span>
        </div>
      </form>
    </main>
  );
}
