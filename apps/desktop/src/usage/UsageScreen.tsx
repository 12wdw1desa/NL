/**
 * The usage screen (UI design note, section 5; architecture invariant E7):
 * tokens in and out, cache hit rate, requests, and cost where the operator
 * has set prices, broken down by day, by device, and by kind of work
 * (conversation, memory forks, tasks, voice), against the operator's limits.
 */

import { useState, useSyncExternalStore } from "react";
import { useI18n } from "../i18n/I18n";
import type { UsageRow, UsageSource } from "./source";
import styles from "./UsageScreen.module.css";

type Breakdown = "day" | "device" | "work";

interface Props {
  source: UsageSource;
}

function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function fmtPct(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function fmtUsd(usd: number): string {
  return `$${usd.toFixed(2)}`;
}

export function UsageScreen({ source }: Props) {
  const { t } = useI18n();
  const snap = useSyncExternalStore(source.subscribe, source.snapshot);
  const [tab, setTab] = useState<Breakdown>("day");

  const hasCost = snap.totals.costUsd !== undefined;
  const rows: readonly UsageRow[] =
    tab === "day"
      ? snap.byDay
      : tab === "device"
        ? snap.byDevice
        : snap.byWork.map((w) => ({ ...w, id: w.kind, label: t.usage.workKinds[w.kind] }));

  return (
    <main className={styles.screen} aria-label={t.usage.title}>
      <div className={styles.column}>
        <p className={styles.intro}>{t.usage.intro(snap.periodLabel)}</p>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t.usage.tokensIn}</span>
            <span className={styles.statValue}>{fmtCount(snap.totals.tokensIn)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t.usage.tokensOut}</span>
            <span className={styles.statValue}>{fmtCount(snap.totals.tokensOut)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t.usage.cacheHit}</span>
            <span className={styles.statValue}>{fmtPct(snap.totals.cacheHitRate)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t.usage.requests}</span>
            <span className={styles.statValue}>{fmtCount(snap.totals.requests)}</span>
          </div>
          {hasCost && (
            <div className={styles.stat}>
              <span className={styles.statLabel}>{t.usage.cost}</span>
              <span className={styles.statValue}>{fmtUsd(snap.totals.costUsd!)}</span>
            </div>
          )}
        </div>

        <section className={styles.section} aria-label={t.usage.limitsTitle}>
          <h2 className={styles.heading}>{t.usage.limitsTitle}</h2>
          <div className={styles.limits}>
            {snap.limits.map((lim) => {
              const pct = Math.min(100, Math.round((lim.used / Math.max(1, lim.limit)) * 100));
              const usedText = lim.unit === "USD" ? fmtUsd(lim.used) : fmtCount(lim.used);
              const limitText = lim.unit === "USD" ? fmtUsd(lim.limit) : `${fmtCount(lim.limit)} ${lim.unit}`;
              return (
                <div key={lim.id} className={styles.limitRow}>
                  <div className={styles.limitHead}>
                    <span>{lim.label}</span>
                    <span>
                      {usedText} / {limitText} ({pct}%)
                    </span>
                  </div>
                  <div className={styles.barTrack} role="progressbar" aria-label={lim.label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className={styles.barFill} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.section} aria-label={t.usage.breakdownTitle}>
          <h2 className={styles.heading}>{t.usage.breakdownTitle}</h2>
          <div className={styles.tabs} role="tablist" aria-label={t.usage.breakdownTitle}>
            {(["day", "device", "work"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                className={styles.tab}
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {t.usage.tabs[id]}
              </button>
            ))}
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t.usage.tabs[tab]}</th>
                  <th className={styles.num}>{t.usage.tokensIn}</th>
                  <th className={styles.num}>{t.usage.tokensOut}</th>
                  <th className={styles.num}>{t.usage.cacheHit}</th>
                  <th className={styles.num}>{t.usage.requests}</th>
                  {hasCost && <th className={styles.num}>{t.usage.cost}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.label}</td>
                    <td className={styles.num}>{fmtCount(row.tokensIn)}</td>
                    <td className={styles.num}>{fmtCount(row.tokensOut)}</td>
                    <td className={styles.num}>{fmtPct(row.cacheHitRate)}</td>
                    <td className={styles.num}>{fmtCount(row.requests)}</td>
                    {hasCost && <td className={styles.num}>{row.costUsd !== undefined ? fmtUsd(row.costUsd) : "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
