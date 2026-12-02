/**
 * Usage (UI design note, section 5, screen 8): tokens in and out, the cache
 * hit rate, requests, and cost where the operator has set prices, today and
 * per day, per device, and per kind of work, against the operator's limits
 * (E7).
 *
 * The figures are stat tiles; the days are one series of bars in the accent,
 * with a tooltip on each bar and a table view; the breakdowns are bars of a
 * whole, labeled with their values, so that no figure is told by color
 * alone. On scripted data for now (demo.ts).
 */

import { useState } from "react";
import { useI18n } from "../i18n/I18n";
import { Button } from "@nl/ui/Button";
import type { Usage } from "./demo";
import { DemoBadge, formatNumber, formatTokens } from "./parts";
import styles from "./Screen.module.css";
import usage from "./UsageScreen.module.css";

export function UsageScreen({ data }: { data: Usage }) {
  const { t, locale } = useI18n();
  const texts = t.screens.usage;
  const [table, setTable] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...data.days.map((day) => day.tokens));
  const share = data.month.used / data.month.limit;
  const tiles: Array<[string, string]> = [
    [texts.tokensIn, formatTokens(data.today.tokensIn, locale)],
    [texts.tokensOut, formatTokens(data.today.tokensOut, locale)],
    [texts.requests, formatNumber(data.today.requests, locale)],
    [texts.cacheHits, `${Math.round(data.today.cacheHitRate * 100)}%`],
    [texts.cost, data.today.cost],
  ];
  const deviceTotal = data.byDevice.reduce((sum, item) => sum + item.tokens, 0);
  const workTotal = data.byWork.reduce((sum, item) => sum + item.tokens, 0);

  return (
    <main className={styles.screen} aria-label={t.sidebar.usage}>
      <div className={styles.column}>
        <p className={styles.intro}>{texts.intro}</p>
        <DemoBadge />

        <section className={styles.section} aria-label={texts.today}>
          <h2 className={styles.heading}>{texts.today}</h2>
          <dl className={usage.tiles}>
            {tiles.map(([label, value]) => (
              <div key={label} className={usage.tile}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.section} aria-label={texts.month}>
          <h2 className={styles.heading}>{texts.month}</h2>
          <div className={usage.meter} role="meter" aria-valuemin={0} aria-valuemax={data.month.limit} aria-valuenow={data.month.used} aria-label={texts.month}>
            <span style={{ width: `${Math.min(100, share * 100)}%` }} />
          </div>
          <span className={styles.meta}>
            {texts.ofLimit(formatTokens(data.month.used, locale), formatTokens(data.month.limit, locale))} · {Math.round(share * 100)}%
          </span>
        </section>

        <section className={styles.section} aria-label={texts.daily}>
          <div className={styles.top}>
            <h2 className={styles.heading}>{texts.daily}</h2>
            <Button size="sm" variant="ghost" aria-pressed={table} onClick={() => setTable(!table)}>
              {texts.table}
            </Button>
          </div>
          {table ? (
            <table className={usage.table}>
              <thead>
                <tr>
                  <th scope="col">{texts.day}</th>
                  <th scope="col">{texts.tokens}</th>
                </tr>
              </thead>
              <tbody>
                {data.days.map((day) => (
                  <tr key={day.day}>
                    <td>{day.day}</td>
                    <td>{formatNumber(day.tokens, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={usage.chart} onMouseLeave={() => setHovered(null)}>
              <div className={usage.grid} aria-hidden>
                <span>{formatTokens(max, locale)}</span>
                <span>{formatTokens(max / 2, locale)}</span>
                <span>0</span>
              </div>
              <ol className={usage.bars} aria-label={texts.daily}>
                {data.days.map((day, index) => (
                  <li
                    key={day.day}
                    className={usage.slot}
                    data-hovered={hovered === index || undefined}
                    onMouseEnter={() => setHovered(index)}
                    aria-label={`${day.day}: ${formatNumber(day.tokens, locale)}`}
                  >
                    <span className={usage.bar} style={{ height: `${(day.tokens / max) * 100}%` }} />
                    {hovered === index && (
                      <span className={usage.tooltip} role="tooltip">
                        <strong>{formatNumber(day.tokens, locale)}</strong>
                        <span>{day.day}</span>
                      </span>
                    )}
                    <span className={usage.label}>{index % 2 === 0 ? day.day : ""}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <div className={usage.split}>
          <Breakdown
            title={texts.byDevice}
            items={data.byDevice.map((item) => ({ label: item.name, tokens: item.tokens }))}
            total={deviceTotal}
            locale={locale}
          />
          <Breakdown
            title={texts.byWork}
            items={data.byWork.map((item) => ({ label: texts.work[item.kind], tokens: item.tokens }))}
            total={workTotal}
            locale={locale}
          />
        </div>
      </div>
    </main>
  );
}

/** Parts of a whole as labeled bars, largest first. */
function Breakdown({ title, items, total, locale }: { title: string; items: Array<{ label: string; tokens: number }>; total: number; locale: string }) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.heading}>{title}</h2>
      <ul className={usage.breakdown}>
        {items.map((item) => (
          <li key={item.label}>
            <span className={usage.breakdownLabel}>
              <span>{item.label}</span>
              <span>
                {formatTokens(item.tokens, locale)} · {Math.round((item.tokens / total) * 100)}%
              </span>
            </span>
            <span className={usage.track}>
              <span style={{ width: `${(item.tokens / total) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
