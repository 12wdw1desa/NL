/**
 * Usage (UI design note, section 8): the same figures as the apps' usage
 * screen, against the operator's limits (E7). Today's figures are stat
 * tiles; the limits are meters labeled with their numbers; the last 14 days
 * are one series of bars in the accent, each with its value in its label,
 * so that nothing is told by color alone.
 */

import type { UserGateway } from "../shared/gateway";
import { formatDay, formatNumber, formatTokens } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Loading, ScreenTop, Section } from "../shared/parts";
import page from "../shared/Page.module.css";

export function UsageScreen({ gateway }: { gateway: UserGateway }) {
  const { t, locale } = useI18n();
  const texts = t.user.usage;
  const { data } = useLoad(() => gateway.usage());
  if (!data) return <Loading />;

  const tiles: Array<[string, string]> = [
    [texts.tokensIn, formatTokens(data.today.tokensIn, locale)],
    [texts.tokensOut, formatTokens(data.today.tokensOut, locale)],
    [texts.requests, formatNumber(data.today.requests, locale)],
    [texts.cacheHits, `${Math.round(data.today.cacheHitRate * 100)}%`],
  ];
  const limits: Array<[string, { used: number; limit: number }]> = [
    [texts.dayLimit, data.day],
    [texts.monthLimit, data.month],
  ];
  const most = Math.max(...data.days.map((day) => day.tokens), 1);
  const deviceMost = Math.max(...data.byDevice.map((item) => item.tokens), 1);

  return (
    <main className={page.column}>
      <ScreenTop title={t.user.nav.usage} intro={texts.intro} />

      <Section title={texts.today}>
        <dl className={page.tiles}>
          {tiles.map(([label, value]) => (
            <div key={label} className={page.tile}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <div className={page.card}>
        {limits.map(([label, { used, limit }]) => (
          <div key={label} className={page.meterRow}>
            <div className={page.meterLabel}>
              <span>{label}</span>
              <span>{texts.of(formatTokens(used, locale), formatTokens(limit, locale))}</span>
            </div>
            <div className={page.meter} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
              <span style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <Section title={texts.days}>
        <div className={page.card}>
          <div className={page.bars} role="list">
            {data.days.map((day) => (
              <div key={day.date} className={page.bar} role="listitem" aria-label={texts.dayTokens(formatDay(day.date, locale), formatTokens(day.tokens, locale))}>
                <span style={{ height: `${(day.tokens / most) * 100}%` }} title={formatTokens(day.tokens, locale)} />
              </div>
            ))}
          </div>
          <div className={page.barLabels} aria-hidden>
            {data.days.map((day, index) => (
              <span key={day.date}>{index % 2 === 1 ? formatDay(day.date, locale) : ""}</span>
            ))}
          </div>
        </div>
      </Section>

      <Section title={texts.byDevice}>
        <div className={page.card}>
          {data.byDevice.map((item) => (
            <div key={item.name} className={page.meterRow}>
              <div className={page.meterLabel}>
                <span>{item.name}</span>
                <span>{formatTokens(item.tokens, locale)}</span>
              </div>
              <div className={page.meter} aria-hidden>
                <span style={{ width: `${(item.tokens / deviceMost) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Section>
    </main>
  );
}
