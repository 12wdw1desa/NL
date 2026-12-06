/**
 * Account (UI design note, section 8): the profile, signing out, exporting
 * everything the account holds, and deleting the account. Memory is offered
 * on this site only inside the export. Deleting asks for a typed word, since
 * it cannot be undone.
 */

import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { UserGateway } from "../shared/gateway";
import { formatBytes, formatDate } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Dialog, Field, Loading, ScreenTop, Section } from "../shared/parts";
import page from "../shared/Page.module.css";

export function AccountScreen({ gateway, onGone, onSignOut }: { gateway: UserGateway; onGone: () => void; onSignOut: () => void }) {
  const { t, locale } = useI18n();
  const texts = t.user.account;
  const { data: profile, reload } = useLoad(() => gateway.profile());
  const [name, setName] = useState<string | null>(null);
  const [exported, setExported] = useState<"idle" | "busy" | number>("idle");
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");

  if (!profile) return <Loading />;
  const shownName = name ?? profile.name;
  return (
    <main className={page.column}>
      <ScreenTop title={t.user.nav.account} />

      <Section title={texts.profile}>
        <form
          className={page.panel}
          onSubmit={async (event) => {
            event.preventDefault();
            await gateway.rename(shownName.trim());
            setName(null);
            reload();
          }}
        >
          <div className={page.grid}>
            <Field label={t.common.name} value={shownName} onChange={(event) => setName(event.target.value)} />
            <Field label={t.common.email} value={profile.email} readOnly />
          </div>
          <div className={page.buttons}>
            <Button type="submit" variant="primary" size="sm" disabled={name === null || shownName.trim() === "" || shownName === profile.name}>
              {t.common.save}
            </Button>
            <Button size="sm" variant="ghost" onClick={onSignOut}>
              {t.common.signOut}
            </Button>
            <span className={page.hint}>{texts.since(formatDate(profile.created, locale))}</span>
          </div>
        </form>
      </Section>

      <Section title={texts.data}>
        <ul className={page.card}>
          <li className={page.row}>
            <span className={page.rowIcon}>
              <Download />
            </span>
            <div className={page.rowMain}>
              <span className={page.rowTitle}>{texts.exportTitle}</span>
              <span className={page.rowMeta}>
                {typeof exported === "number" ? texts.exportReady(formatBytes(exported, locale)) : texts.exportHint}
              </span>
            </div>
            <div className={page.rowActions}>
              {typeof exported === "number" ? (
                <Button size="sm" variant="primary" icon={<Download />}>
                  {texts.download}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={exported === "busy"}
                  onClick={async () => {
                    setExported("busy");
                    setExported((await gateway.exportData()).bytes);
                  }}
                >
                  {exported === "busy" ? texts.exporting : texts.exportStart}
                </Button>
              )}
            </div>
          </li>
          <li className={page.row}>
            <span className={page.rowIcon}>
              <Trash2 />
            </span>
            <div className={page.rowMain}>
              <span className={page.rowTitle}>{texts.deleteTitle}</span>
              <span className={page.rowMeta}>{texts.deleteHint}</span>
            </div>
            <div className={page.rowActions}>
              <Button size="sm" variant="danger" onClick={() => setDeleting(true)}>
                {texts.deleteButton}
              </Button>
            </div>
          </li>
        </ul>
      </Section>

      {deleting && (
        <Dialog
          title={texts.deleteConfirm}
          description={texts.deleteHint}
          submit={texts.deleteButton}
          danger
          disabled={typed.trim() !== texts.deleteWord}
          onSubmit={async () => {
            await gateway.deleteAccount();
            onGone();
          }}
          onClose={() => {
            setDeleting(false);
            setTyped("");
          }}
        >
          <Field label={texts.deleteType(texts.deleteWord)} autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
        </Dialog>
      )}
    </main>
  );
}
