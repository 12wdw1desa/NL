/**
 * The usage screen's seam (UI design note, section 5; architecture
 * invariant E7). Stage 1 backs this with a scripted fake; Stage 2 wires it
 * to the gateway's usage and operator-limit endpoints.
 */

export type WorkKind = "conversation" | "memory" | "tasks" | "voice";

export interface UsageTotals {
  tokensIn: number;
  tokensOut: number;
  /** Fraction between 0 and 1. */
  cacheHitRate: number;
  requests: number;
  /** Present only when the gateway operator has configured prices. */
  costUsd?: number;
}

export interface UsageRow extends UsageTotals {
  id: string;
  label: string;
}

export interface WorkUsageRow extends UsageTotals {
  kind: WorkKind;
}

export interface UsageLimit {
  id: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
}

export interface UsageSnapshot {
  periodLabel: string;
  totals: UsageTotals;
  limits: readonly UsageLimit[];
  byDay: readonly UsageRow[];
  byDevice: readonly UsageRow[];
  byWork: readonly WorkUsageRow[];
}

export interface UsageSource {
  subscribe(listener: () => void): () => void;
  snapshot(): UsageSnapshot;
}
