/**
 * Do not disturb (UI design note, sections 4.14 and 6).
 *
 * While it holds, a message that arrives in the background goes nowhere but
 * its session: no bubble beside the pet and no system notification. It
 * holds during the quiet hours set in Settings, and for a while chosen from
 * the tray's menu: an hour, or until tomorrow morning. Both are kept on this
 * device, in storage every window of the app shares, so that the main
 * window reads what the menu window set.
 */

import type { QuietHours } from "../settings/prefs";

export type QuietChoice = "off" | "hour" | "morning";

export const QUIET_KEY = "nl.quiet";

/** When "until tomorrow morning" ends, local time. */
export const MORNING_HOUR = 8;

interface StoredQuiet {
  choice: QuietChoice;
  /** Epoch milliseconds. */
  until: number;
}

/** When a choice made at `now` ends, in epoch milliseconds; 0 for off. */
export function quietUntil(choice: QuietChoice, now: Date): number {
  if (choice === "off") return 0;
  if (choice === "hour") return now.getTime() + 60 * 60 * 1000;
  const morning = new Date(now);
  morning.setHours(MORNING_HOUR, 0, 0, 0);
  if (morning.getTime() <= now.getTime()) morning.setDate(morning.getDate() + 1);
  return morning.getTime();
}

/** The choice made from the tray that still holds at `now`, or off. */
export function currentQuiet(now: Date, storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): QuietChoice {
  try {
    const stored = JSON.parse(storage?.getItem(QUIET_KEY) ?? "null") as StoredQuiet | null;
    if (stored && (stored.choice === "hour" || stored.choice === "morning") && stored.until > now.getTime()) return stored.choice;
  } catch {
    // A damaged value is the same as none.
  }
  return "off";
}

export function setQuiet(choice: QuietChoice, now: Date, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage) {
  storage?.setItem(QUIET_KEY, JSON.stringify({ choice, until: quietUntil(choice, now) } satisfies StoredQuiet));
}

const minutes = (time: string) => {
  const [hours = 0, rest = 0] = time.split(":").map(Number);
  return hours * 60 + rest;
};

/** Whether `now` falls in the quiet hours; hours that end before they start run past midnight. */
export function inQuietHours(now: Date, hours: QuietHours): boolean {
  if (!hours.on) return false;
  const at = now.getHours() * 60 + now.getMinutes();
  const from = minutes(hours.from);
  const to = minutes(hours.to);
  if (from === to) return false;
  return from < to ? at >= from && at < to : at >= from || at < to;
}

/** Whether do not disturb holds at `now`, from the tray's choice or the quiet hours. */
export function isQuiet(now: Date, hours: QuietHours, storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): boolean {
  return currentQuiet(now, storage) !== "off" || inQuietHours(now, hours);
}
