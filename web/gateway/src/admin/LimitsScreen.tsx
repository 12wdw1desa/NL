/**
 * Limits (UI design note, section 8; E7): the defaults for every account,
 * and the accounts with their own limits, which replace the defaults for
 * that account. An empty field means no limit.
 */

import { useState } from "react";
import { Gauge, Plus } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { AdminGateway, LimitOverride, Limits } from "../shared/gateway";
import { formatNumber } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Dialog, Field, Loading, ScreenTop, Section } from "../shared/parts";
import page from "../shared/Page.module.css";

const FIELDS = ["tokensPerDay", "tokensPerMonth", "requestsPerMinute", "devices"] as const satisfies ReadonlyArray<keyof Limits>;

/** Limits as the fields show them: digits, or empty for no limit. */
type Draft = Record<keyof Limits, string>;

const toDraft = (limits: Limits): Draft =>
  Object.fromEntries(FIELDS.map((field) => [field, limits[field] === null ? "" : String(limits[field])])) as Draft;

/** The limits a draft stands for, or null while a field holds something other than a whole number. */
export function fromDraft(draft: Draft): Limits | null {
  const limits = {} as Limits;
  for (const field of FIELDS) {
    const text = draft[field].trim().replaceAll(",", "");
    if (text === "") limits[field] = null;
    else if (/^\d+$/.test(text)) limits[field] = Number(text);
    else return null;
  }
  return limits;
}

function LimitFields({ draft, onChange }: { draft: Draft; onChange: (draft: Draft) => void }) {
  const { t } = useI18n();
  return (
    <div className={page.grid}>
      {FIELDS.map((field) => (
        <Field
          key={field}
          label={t.admin.limits[field]}
          inputMode="numeric"
          placeholder={t.common.noLimit}
          value={draft[field]}
          onChange={(event) => onChange({ ...draft, [field]: event.target.value })}
        />
      ))}
    </div>
  );
}

export function LimitsScreen({ gateway }: { gateway: AdminGateway }) {
  const { t, locale } = useI18n();
  const texts = t.admin.limits;
  const { data, reload } = useLoad(() => Promise.all([gateway.limits(), gateway.accounts()]));
  // The fields as edited; null until the first edit. They stay after saving, so that the saved values show while the gateway reloads.
  const [defaults, setDefaults] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState<{ account: string; draft: Draft } | null>(null);

  if (!data) return <Loading />;
  const [{ defaults: current, overrides }, accounts] = data;
  const draft = defaults ?? toDraft(current);
  const parsed = fromDraft(draft);
  const show = (limits: Limits) =>
    FIELDS.map((field) => `${texts[field]}: ${limits[field] === null ? t.common.noLimit : formatNumber(limits[field], locale)}`).join(" · ");
  const free = accounts.filter((account) => account.status !== "invited" && !overrides.some((item) => item.account === account.id));
  const edit = (item: LimitOverride) => setEditing({ account: item.account, draft: toDraft(item.limits) });
  const editingParsed = editing && fromDraft(editing.draft);

  return (
    <main className={page.column}>
      <ScreenTop title={t.admin.nav.limits} intro={texts.intro} />

      <Section title={texts.defaults}>
        <form
          className={page.panel}
          onSubmit={async (event) => {
            event.preventDefault();
            if (!parsed) return;
            await gateway.setDefaults(parsed);
            setDirty(false);
            setSaved(true);
            reload();
          }}
        >
          <LimitFields
            draft={draft}
            onChange={(next) => {
              setDefaults(next);
              setDirty(true);
              setSaved(false);
            }}
          />
          <div className={page.buttons}>
            <Button type="submit" variant="primary" size="sm" disabled={!parsed || !dirty}>
              {t.common.save}
            </Button>
            <span className={page.hint} role="status">
              {saved ? t.common.saved : texts.blankHint}
            </span>
          </div>
        </form>
      </Section>

      <Section
        title={texts.overrides}
        action={
          free.length > 0 && (
            <Button size="sm" icon={<Plus />} onClick={() => setEditing({ account: free[0]!.id, draft: toDraft(current) })}>
              {texts.add}
            </Button>
          )
        }
      >
        <p className={page.hint}>{texts.overridesHint}</p>
        <ul className={page.card} aria-label={texts.overrides}>
          {overrides.map((item) => (
            <li key={item.account} className={page.row}>
              <span className={page.rowIcon}>
                <Gauge aria-hidden />
              </span>
              <div className={page.rowMain}>
                <span className={page.rowTitle}>{item.name}</span>
                <span className={page.rowMeta}>{show(item.limits)}</span>
              </div>
              <div className={page.rowActions}>
                <Button size="sm" variant="ghost" onClick={() => edit(item)}>
                  {texts.edit}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await gateway.removeOverride(item.account);
                    reload();
                  }}
                >
                  {t.common.remove}
                </Button>
              </div>
            </li>
          ))}
          {overrides.length === 0 && (
            <li className={page.row}>
              <span className={page.hint}>{texts.noOverrides}</span>
            </li>
          )}
        </ul>
      </Section>

      {editing && (
        <Dialog
          title={texts.editTitle(accounts.find((account) => account.id === editing.account)?.name ?? "")}
          description={texts.blankHint}
          submit={t.common.save}
          disabled={!editingParsed}
          onSubmit={async () => {
            if (!editingParsed) return false;
            await gateway.setOverride(editing.account, editingParsed);
            reload();
          }}
          onClose={() => setEditing(null)}
        >
          {!overrides.some((item) => item.account === editing.account) && (
            <label className={page.field}>
              <span>{texts.account}</span>
              <select className={page.input} value={editing.account} onChange={(event) => setEditing({ ...editing, account: event.target.value })}>
                {free.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name || account.email}
                  </option>
                ))}
              </select>
            </label>
          )}
          <LimitFields draft={editing.draft} onChange={(draft) => setEditing({ ...editing, draft })} />
        </Dialog>
      )}
    </main>
  );
}
