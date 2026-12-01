/**
 * Scripted fake usage metrics for Stage 1 (E2, E7). Reports tokens in/out,
 * cache hit rate, requests, optional operator cost, limits, and breakdowns
 * by day, by device, and by kind of work (conversation, memory forks,
 * tasks, voice) in both languages.
 */

import type { Locale } from "../i18n/messages";
import type { UsageSnapshot, UsageSource } from "./source";

function buildSnapshot(locale: Locale, priced: boolean): UsageSnapshot {
  const zh = locale === "zh-CN";
  const cost = (usd: number) => (priced ? { costUsd: usd } : {});
  return {
    periodLabel: zh ? "近 7 天" : "Last 7 days",
    totals: {
      tokensIn: 1_420_000,
      tokensOut: 186_400,
      cacheHitRate: 0.84,
      requests: 412,
      ...cost(1.38),
    },
    limits: [
      { id: "daily-tokens", label: zh ? "每日 Token 限额" : "Daily token limit", used: 245_000, limit: 1_000_000, unit: "tokens" },
      { id: "daily-requests", label: zh ? "每日请求限额" : "Daily request limit", used: 68, limit: 300, unit: zh ? "次" : "req" },
      ...(priced
        ? [{ id: "monthly-budget", label: zh ? "本月预算上限" : "Monthly budget cap", used: 1.38, limit: 20, unit: "USD" }]
        : []),
    ],
    byDay: [
      { id: "d1", label: zh ? "今天" : "Today", tokensIn: 245_000, tokensOut: 31_200, cacheHitRate: 0.87, requests: 68, ...cost(0.22) },
      { id: "d2", label: zh ? "昨天" : "Yesterday", tokensIn: 310_000, tokensOut: 40_500, cacheHitRate: 0.85, requests: 91, ...cost(0.31) },
      { id: "d3", label: zh ? "2 天前" : "2 days ago", tokensIn: 280_000, tokensOut: 36_100, cacheHitRate: 0.82, requests: 84, ...cost(0.28) },
    ],
    byDevice: [
      { id: "desk", label: zh ? "书房电脑" : "Desk PC", tokensIn: 910_000, tokensOut: 118_000, cacheHitRate: 0.86, requests: 254, ...cost(0.87) },
      { id: "phone", label: zh ? "手机" : "Phone", tokensIn: 340_000, tokensOut: 46_200, cacheHitRate: 0.81, requests: 108, ...cost(0.34) },
      { id: "bookshelf", label: zh ? "书架" : "Bookshelf", tokensIn: 170_000, tokensOut: 22_200, cacheHitRate: 0.79, requests: 50, ...cost(0.17) },
    ],
    byWork: [
      { kind: "conversation", tokensIn: 960_000, tokensOut: 132_000, cacheHitRate: 0.86, requests: 270, ...cost(0.92) },
      { kind: "memory", tokensIn: 210_000, tokensOut: 18_400, cacheHitRate: 0.91, requests: 64, ...cost(0.16) },
      { kind: "tasks", tokensIn: 180_000, tokensOut: 26_000, cacheHitRate: 0.76, requests: 52, ...cost(0.21) },
      { kind: "voice", tokensIn: 70_000, tokensOut: 10_000, cacheHitRate: 0.68, requests: 26, ...cost(0.09) },
    ],
  };
}

export interface FakeUsageOptions {
  priced?: boolean;
}

export function createFakeUsageSource(locale: Locale, options: FakeUsageOptions = {}): UsageSource {
  const snap = buildSnapshot(locale, options.priced ?? true);
  return {
    subscribe() {
      return () => {};
    },
    snapshot() {
      return snap;
    },
  };
}
