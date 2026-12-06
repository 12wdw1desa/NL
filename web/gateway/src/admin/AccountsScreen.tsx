/**
 * Accounts (UI design note, section 8): everyone with an account, with
 * invitations, disabling, and deleting, and the sign-up policy that decides
 * who can join. The operator's own account cannot be disabled or deleted
 * here, so that the gateway never loses its operator.
 */

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { Account, AdminGateway, Invitation } from "../shared/gateway";
import { formatDate, formatTokens } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Dialog, Field, Loading, ScreenTop, Section } from "../shared/parts";
import page from "../shared/Page.module.css";
import { PolicyChoice } from "./PolicyChoice";

export function AccountsScreen({ gateway }: { gateway: AdminGateway }) {
  const { t, locale } = useI18n();
  const texts = t.admin.accounts;
  const { data, reload } = useLoad(() => Promise.all([gateway.accounts(), gateway.overview()]));
  const [query, setQuery] = useState("");
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);

  if (!data) return <Loading />;
  const [accounts, overview] = data;
  const words = query.trim().toLowerCase();
  const shown = accounts.filter((account) => !words || `${account.name} ${account.email}`.toLowerCase().includes(words));
  const who = (account: Account) => account.name || account.email;

  return (
    <main className={page.column}>
      <ScreenTop
        title={t.admin.nav.accounts}
        intro={texts.intro}
        action={
          <Button variant="primary" icon={<Plus />} onClick={() => setInviting(true)}>
            {texts.invite}
          </Button>
        }
      />

      <Section title={texts.policy}>
        <PolicyChoice
          value={overview.policy}
          onChange={async (policy) => {
            await gateway.setPolicy(policy);
            reload();
          }}
        />
      </Section>

      <Section title={t.admin.nav.accounts}>
        <div className={page.field}>
          <label className={page.searchBox}>
            <Search aria-hidden />
            <input className={page.input} type="search" aria-label={texts.search} placeholder={texts.search} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <ul className={page.card} aria-label={t.admin.nav.accounts}>
          {shown.map((account) => (
            <li key={account.id} className={page.row}>
              <span className={page.initial} aria-hidden>
                {(account.name || account.email).slice(0, 1).toUpperCase()}
              </span>
              <div className={page.rowMain}>
                <span className={page.rowTitle}>
                  {who(account)}
                  {account.operator && <span className={page.tagAccent}>{texts.operator}</span>}
                  {account.status !== "active" && (
                    <span className={account.status === "disabled" ? page.tagWarning : page.tag}>{texts.status[account.status]}</span>
                  )}
                </span>
                <span className={page.rowMeta}>
                  {account.name && `${account.email} · `}
                  {texts.devices(account.devices)} · {texts.tokens(formatTokens(account.tokensMonth, locale))} · {formatDate(account.created, locale)}
                </span>
              </div>
              {!account.operator && (
                <div className={page.rowActions}>
                  {account.status !== "invited" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await gateway.setDisabled(account.id, account.status === "active");
                        reload();
                      }}
                    >
                      {account.status === "active" ? texts.disable : texts.enable}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(account)}>
                    {t.common.delete}
                  </Button>
                </div>
              )}
            </li>
          ))}
          {shown.length === 0 && (
            <li className={page.row}>
              <span className={page.hint}>{texts.none}</span>
            </li>
          )}
        </ul>
      </Section>

      {inviting && (
        <Dialog
          title={invitation ? texts.invited(invitation.email) : texts.inviteTitle}
          description={invitation ? texts.copyHint : texts.inviteHint}
          submit={invitation ? undefined : texts.invite}
          disabled={!email.includes("@")}
          onSubmit={async () => {
            setInvitation(await gateway.invite(email.trim()));
            reload();
            // The dialog stays open to show the code.
            return false as const;
          }}
          onClose={() => {
            setInviting(false);
            setInvitation(null);
            setEmail("");
          }}
        >
          {invitation ? (
            <p className={page.code}>{invitation.code}</p>
          ) : (
            <Field label={t.common.email} type="email" autoFocus value={email} onChange={(event) => setEmail(event.target.value)} />
          )}
        </Dialog>
      )}
      {deleting && (
        <Dialog
          title={texts.deleteConfirm(who(deleting))}
          description={texts.deleteHint}
          submit={t.common.delete}
          danger
          onSubmit={async () => {
            await gateway.deleteAccount(deleting.id);
            reload();
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  );
}
