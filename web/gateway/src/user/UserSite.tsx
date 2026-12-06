/**
 * The gateway's user site (UI design note, section 8), for everyone with an
 * account: sign-up and sign-in, then Account, Devices, and Usage as tabs,
 * with the operator's terms, privacy policy, and AI disclosure in the
 * footer, which can be read signed out too.
 */

import { useEffect, useState } from "react";
import { BarChart3, MonitorSmartphone, UserRound } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { UserGateway } from "../shared/gateway";
import { useHashPage } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Brand, LanguageSelect, Loading } from "../shared/parts";
import { SignIn } from "../shared/SignIn";
import shell from "../shared/Shell.module.css";
import { AccountScreen } from "./AccountScreen";
import { DevicesScreen } from "./DevicesScreen";
import { LegalScreen, type LegalPage } from "./LegalScreen";
import { UsageScreen } from "./UsageScreen";
import type { SignUpPolicy } from "../shared/gateway";

const PAGES = ["account", "devices", "usage", "terms", "privacy", "disclosure"] as const;
type Page = (typeof PAGES)[number];
const LEGAL: readonly Page[] = ["terms", "privacy", "disclosure"];

export function UserSite({ gateway }: { gateway: UserGateway }) {
  const { t } = useI18n();
  const [page, go] = useHashPage(PAGES);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [policy, setPolicy] = useState<SignUpPolicy | null>(null);
  useEffect(() => {
    void gateway.session().then(setSignedIn);
    void gateway.policy().then(setPolicy);
  }, [gateway]);

  const signOut = async () => {
    await gateway.signOut();
    setSignedIn(false);
  };
  const legal = LEGAL.includes(page);

  // The sign-in screen waits for the policy, which decides whether it offers sign-up.
  if (signedIn === null || policy === null) return <Loading />;
  if (!signedIn && !legal) {
    return (
      <SignIn
        policy={policy}
        onSignIn={async (email, password) => {
          await gateway.signIn(email, password);
          setSignedIn(true);
        }}
        onSignUp={async (name, email, password, invitation) => {
          await gateway.signUp(name, email, password, invitation);
          setSignedIn(true);
        }}
      />
    );
  }

  const tabs = [
    ["account", t.user.nav.account, <UserRound key="i" />],
    ["devices", t.user.nav.devices, <MonitorSmartphone key="i" />],
    ["usage", t.user.nav.usage, <BarChart3 key="i" />],
  ] as const;

  return (
    <div className={shell.page}>
      <header className={shell.bar}>
        <Brand />
        {signedIn && (
          <nav className={shell.tabs} aria-label={t.common.nl}>
            {tabs.map(([key, label, icon]) => (
              <button key={key} type="button" className={shell.tab} aria-current={page === key ? "page" : undefined} onClick={() => go(key)}>
                {icon}
                {label}
              </button>
            ))}
          </nav>
        )}
        <div className={shell.end}>
          <LanguageSelect />
          {signedIn ? (
            <Button size="sm" variant="ghost" onClick={signOut}>
              {t.common.signOut}
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => go("account")}>
              {t.signIn.submit}
            </Button>
          )}
        </div>
      </header>
      <div className={shell.main}>
        {page === "account" && <AccountScreen gateway={gateway} onGone={() => setSignedIn(false)} onSignOut={signOut} />}
        {page === "devices" && <DevicesScreen gateway={gateway} />}
        {page === "usage" && <UsageScreen gateway={gateway} />}
        {legal && <LegalScreen gateway={gateway} page={page as LegalPage} />}
      </div>
      <footer className={shell.footer}>
        <a href="#terms">{t.user.footer.terms}</a>
        <a href="#privacy">{t.user.footer.privacy}</a>
        <a href="#disclosure">{t.user.footer.disclosure}</a>
      </footer>
    </div>
  );
}
