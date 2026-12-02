/**
 * The operator's texts: terms of service, privacy policy, and the AI
 * disclosure (UI design note, section 8). The operator writes them in the
 * admin site's Compliance screen, in each language.
 */

import type { UserGateway } from "../shared/gateway";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Loading, ScreenTop } from "../shared/parts";
import page from "../shared/Page.module.css";

export type LegalPage = "terms" | "privacy" | "disclosure";

export function LegalScreen({ gateway, page: which }: { gateway: UserGateway; page: LegalPage }) {
  const { t, locale } = useI18n();
  // Reloads when the language changes: the operator writes each language's text.
  const { data } = useLoad(() => gateway.legal(locale), [locale]);
  return (
    <main className={page.column}>
      <ScreenTop title={t.user.legal[which]} />
      {data ? (
        <div className={page.panel}>
          <p className={page.prose}>{data[which]}</p>
        </div>
      ) : (
        <Loading />
      )}
    </main>
  );
}
