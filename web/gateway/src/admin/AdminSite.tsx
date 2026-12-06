/**
 * The gateway's admin site (UI design note, section 8), for the operator:
 * first-run setup on a new gateway, then sign-in, then a console of
 * Overview, Keys, Accounts, Limits, and Compliance. It shows no
 * conversation or memory content.
 */

import { useEffect, useState } from "react";
import { Gauge, KeyRound, LayoutDashboard, Scale, Users } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { AdminGateway } from "../shared/gateway";
import { useHashPage } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Brand, LanguageSelect, Loading } from "../shared/parts";
import { SignIn } from "../shared/SignIn";
import shell from "../shared/Shell.module.css";
import { AccountsScreen } from "./AccountsScreen";
import { ComplianceScreen } from "./ComplianceScreen";
import { KeysScreen } from "./KeysScreen";
import { LimitsScreen } from "./LimitsScreen";
import { OverviewScreen } from "./OverviewScreen";
import { SetupScreen } from "./SetupScreen";

const PAGES = ["overview", "keys", "accounts", "limits", "compliance"] as const;
const ICONS = { overview: LayoutDashboard, keys: KeyRound, accounts: Users, limits: Gauge, compliance: Scale };

export function AdminSite({ gateway }: { gateway: AdminGateway }) {
  const { t } = useI18n();
  const [page, go] = useHashPage(PAGES);
  // Null until the gateway answers: whether setup ran, and whether this tab is signed in.
  const [setUp, setSetUp] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    void gateway.isSetUp().then(setSetUp);
    void gateway.session().then(setSignedIn);
  }, [gateway]);

  if (setUp === null || signedIn === null) return <Loading />;
  if (!setUp) {
    return (
      <SetupScreen
        onSetUp={async (input) => {
          await gateway.setUp(input);
          setSetUp(true);
          setSignedIn(true);
          go("overview");
        }}
      />
    );
  }
  if (!signedIn) {
    return (
      <SignIn
        site={t.admin.site}
        onSignIn={async (email, password) => {
          await gateway.signIn(email, password);
          setSignedIn(true);
        }}
      />
    );
  }

  return (
    <div className={shell.console}>
      <aside className={shell.side}>
        <div className={shell.brandRow}>
          <Brand site={t.admin.site} />
        </div>
        <nav className={shell.tabs} aria-label={t.admin.site}>
          {PAGES.map((key) => {
            const Icon = ICONS[key];
            return (
              <button key={key} type="button" className={shell.tab} aria-current={page === key ? "page" : undefined} onClick={() => go(key)}>
                <Icon aria-hidden />
                {t.admin.nav[key]}
              </button>
            );
          })}
        </nav>
        <div className={shell.sideEnd}>
          <LanguageSelect />
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await gateway.signOut();
              setSignedIn(false);
            }}
          >
            {t.common.signOut}
          </Button>
        </div>
      </aside>
      <div className={shell.main}>
        {page === "overview" && <OverviewScreen gateway={gateway} />}
        {page === "keys" && <KeysScreen gateway={gateway} />}
        {page === "accounts" && <AccountsScreen gateway={gateway} />}
        {page === "limits" && <LimitsScreen gateway={gateway} />}
        {page === "compliance" && <ComplianceScreen gateway={gateway} />}
      </div>
    </div>
  );
}
