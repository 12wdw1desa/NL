/**
 * Overview (UI design note, section 8): the gateway's version and uptime,
 * the health of PostgreSQL and Redis (E4), and counts of accounts, devices
 * online, and tokens. Health is a word beside a dot, never color alone.
 */

import { ShieldCheck } from "lucide-react";
import type { AdminGateway, Health } from "../shared/gateway";
import { formatNumber, formatTokens } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Loading, ScreenTop, Section } from "../shared/parts";
import page from "../shared/Page.module.css";

const DOTS: Record<Health, string> = { ok: page.dotOn!, degraded: page.dotWarning!, down: page.dotDanger! };

export function OverviewScreen({ gateway }: { gateway: AdminGateway }) {
  const { t, locale } = useI18n();
  const texts = t.admin.overview;
  const { data } = useLoad(() => gateway.overview());
  if (!data) return <Loading />;

  const counts: Array<[string, string]> = [
    [texts.accounts, formatNumber(data.accounts, locale)],
    [texts.devicesOnline, formatNumber(data.devicesOnline, locale)],
    [texts.tokensToday, formatTokens(data.tokensToday, locale)],
    [texts.tokensMonth, formatTokens(data.tokensMonth, locale)],
  ];
  const services: Array<[string, Health]> = [
    [texts.postgres, data.postgres],
    [texts.redis, data.redis],
  ];
  return (
    <main className={page.column}>
      <ScreenTop title={t.admin.nav.overview} />

      <dl className={page.tiles}>
        {counts.map(([label, value]) => (
          <div key={label} className={page.tile}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <Section title={texts.health}>
        <dl className={page.tiles}>
          {services.map(([label, health]) => (
            <div key={label} className={page.tile}>
              <dt>{label}</dt>
              <dd>
                <span className={DOTS[health]} aria-hidden />
                {texts.health_[health]}
              </dd>
            </div>
          ))}
          <div className={page.tile}>
            <dt>{texts.version}</dt>
            <dd>{data.version}</dd>
          </div>
          <div className={page.tile}>
            <dt>{texts.uptime}</dt>
            <dd>{texts.days(Math.floor(data.uptime / 86_400), Math.floor((data.uptime % 86_400) / 3600))}</dd>
          </div>
        </dl>
      </Section>

      <ul className={page.card}>
        <li className={page.row}>
          <span className={page.rowIcon}>
            <ShieldCheck aria-hidden />
          </span>
          <div className={page.rowMain}>
            <span className={page.rowTitle}>
              {texts.policy}: {t.common.policies[data.policy]}
            </span>
            <span className={page.rowMeta}>{texts.privacy}</span>
          </div>
        </li>
      </ul>
    </main>
  );
}
