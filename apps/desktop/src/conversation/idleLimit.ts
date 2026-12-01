/**
 * How long an idle session waits before it archives itself (UI design note,
 * section 4.11), as the user sets it in Settings > Sessions.
 *
 * *(user, 2026-12-01)* Archiving summarizes the session (S5), and the
 * summary is a fork that reuses the session's whole prompt, so it hits the
 * provider's prompt cache while the cache still holds that prompt. Once the
 * cache has expired, the next message to a long session pays for its whole
 * conversation again. Auto therefore archives 5 minutes before the session's
 * prompt cache expires, so that a long conversation is summarized cheaply
 * and carrying on from the summary starts small. A cache that lasts only 5
 * minutes (Claude's default) leaves no room for that, so Auto then waits 3
 * days, as a plain tidy-up.
 *
 * How long the cache lasts depends on the provider and the model behind the
 * session, so the source resolves Auto per session (source.ts).
 */

/** A choice of idle time: Auto, or a number of minutes. */
export type IdleLimit = "auto" | number;

const HOUR = 60;
const DAY = 24 * HOUR;

/** The choices offered in Settings, in order. */
export const IDLE_LIMITS: readonly IdleLimit[] = ["auto", 10, 30, HOUR, 2 * HOUR, DAY, 3 * DAY, 7 * DAY];

export const DEFAULT_IDLE_LIMIT: IdleLimit = "auto";

/** How long before the cache expires Auto archives, in minutes. */
export const AUTO_MARGIN = 5;

/** What Auto waits when the cache is too short to archive before it expires, in minutes. */
export const AUTO_FALLBACK = 3 * DAY;

/** The idle time in minutes that `limit` means for a session whose prompt cache lasts `cacheMinutes`. */
export function resolveIdleLimit(limit: IdleLimit, cacheMinutes: number): number {
  if (limit !== "auto") return limit;
  return cacheMinutes > AUTO_MARGIN ? cacheMinutes - AUTO_MARGIN : AUTO_FALLBACK;
}

/** Reads a stored choice; anything that is not one of the choices is the default. */
export function parseIdleLimit(value: string | null | undefined): IdleLimit {
  if (value === "auto") return "auto";
  const minutes = Number(value);
  return IDLE_LIMITS.includes(minutes) ? minutes : DEFAULT_IDLE_LIMIT;
}
