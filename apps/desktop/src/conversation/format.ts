/** Formatting shared by the conversation's blocks. */

import type { Messages } from "../i18n/messages";

/**
 * A span of minutes as the idle setting and countdown show it: minutes under
 * an hour ("26 min"), hours up to a day ("24 hours"), days above ("3 days"),
 * rounded to the nearest whole unit.
 */
export function formatSpan(minutes: number, t: Messages): string {
  if (minutes < 60) return t.time.spanMinutes(minutes);
  if (minutes <= 24 * 60) return t.time.spanHours(Math.round(minutes / 60));
  return t.time.spanDays(Math.round(minutes / (24 * 60)));
}

/**
 * A duration as the rows show it: one decimal under ten seconds ("1.2 s"),
 * whole seconds under a minute ("42 s"), minutes and seconds above ("1:12").
 */
export function formatDuration(milliseconds: number, t: Messages): string {
  const seconds = milliseconds / 1000;
  if (seconds < 10) return t.time.seconds(Math.round(seconds * 10) / 10);
  if (seconds < 60) return t.time.seconds(Math.round(seconds));
  const whole = Math.round(seconds);
  return t.time.minutes(Math.floor(whole / 60), whole % 60);
}
