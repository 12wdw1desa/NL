/**
 * Provider keys (UI design note, section 8; T3): add, rotate, delete. A key
 * is typed once and never shown again: the list shows only its label and
 * its last four characters, and rotating asks for the whole new key.
 */

import { useState } from "react";
import { KeyRound, Plus } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { AdminGateway, ProviderKey } from "../shared/gateway";
import { formatAgo, formatDate } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Dialog, Field, Loading, ScreenTop } from "../shared/parts";
import page from "../shared/Page.module.css";

type Editing = { kind: "add" } | { kind: "rotate"; key: ProviderKey } | { kind: "delete"; key: ProviderKey };

export function KeysScreen({ gateway }: { gateway: AdminGateway }) {
  const { t, locale } = useI18n();
  const texts = t.admin.keys;
  const { data: keys, reload } = useLoad(() => gateway.keys());
  const [editing, setEditing] = useState<Editing | null>(null);
  const [label, setLabel] = useState("");
  const [secret, setSecret] = useState("");
  const close = () => {
    setEditing(null);
    setLabel("");
    setSecret("");
  };

  if (!keys) return <Loading />;
  return (
    <main className={page.column}>
      <ScreenTop
        title={t.admin.nav.keys}
        intro={texts.intro}
        action={
          <Button variant="primary" icon={<Plus />} onClick={() => setEditing({ kind: "add" })}>
            {texts.add}
          </Button>
        }
      />
      <ul className={page.card} aria-label={t.admin.nav.keys}>
        {keys.map((key) => (
          <li key={key.id} className={page.row}>
            <span className={page.rowIcon}>
              <KeyRound aria-hidden />
            </span>
            <div className={page.rowMain}>
              <span className={page.rowTitle}>
                {key.label}
                <span className={page.tag}>DeepSeek</span>
                <code className={page.rowMeta}>••••{key.hint}</code>
              </span>
              <span className={page.rowMeta}>
                {texts.added(formatDate(key.added, locale))} · {key.lastUsed ? texts.lastUsed(formatAgo(key.lastUsed, locale)) : texts.neverUsed}
              </span>
            </div>
            <div className={page.rowActions}>
              <Button size="sm" variant="ghost" onClick={() => setEditing({ kind: "rotate", key })}>
                {texts.rotate}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing({ kind: "delete", key })}>
                {t.common.delete}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {editing?.kind === "add" && (
        <Dialog
          title={texts.add}
          submit={texts.add}
          disabled={label.trim() === "" || secret.trim().length < 8}
          onSubmit={async () => {
            await gateway.addKey(label.trim(), secret.trim());
            reload();
          }}
          onClose={close}
        >
          <Field label={texts.label} value={label} autoFocus onChange={(event) => setLabel(event.target.value)} />
          <Field
            label={texts.secret}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="sk-…"
            hint={texts.secretHint}
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
          />
        </Dialog>
      )}
      {editing?.kind === "rotate" && (
        <Dialog
          title={texts.rotateTitle(editing.key.label)}
          description={texts.rotateHint}
          submit={texts.rotate}
          disabled={secret.trim().length < 8}
          onSubmit={async () => {
            await gateway.rotateKey(editing.key.id, secret.trim());
            reload();
          }}
          onClose={close}
        >
          <Field
            label={texts.secret}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="sk-…"
            hint={texts.secretHint}
            value={secret}
            autoFocus
            onChange={(event) => setSecret(event.target.value)}
          />
        </Dialog>
      )}
      {editing?.kind === "delete" && (
        <Dialog
          title={texts.deleteConfirm(editing.key.label)}
          description={keys.length === 1 ? texts.lastKey : texts.deleteHint}
          submit={t.common.delete}
          danger
          onSubmit={async () => {
            await gateway.deleteKey(editing.key.id);
            reload();
          }}
          onClose={close}
        />
      )}
    </main>
  );
}
