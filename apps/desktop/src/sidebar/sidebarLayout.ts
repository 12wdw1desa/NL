/**
 * How the user arranged the sidebar's groups (UI design note, section 5):
 * which are folded and in what order, kept on this device. A group is
 * known by a key: `SHARED` for the shared sessions, or a device's node id.
 *
 * The default order is Shared, then this device, then the other devices as
 * the account lists them; a group the saved order does not know yet, such
 * as a device added later, goes at the end.
 */

export const SHARED = "shared";

export interface SidebarLayout {
  /** Keys in the order the user chose; may name groups that no longer exist. */
  order: string[];
  folded: string[];
}

const KEY = "nl.sidebarLayout";

export function loadLayout(): SidebarLayout {
  try {
    const value: unknown = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "null");
    if (value && typeof value === "object") {
      const { order, folded } = value as Record<string, unknown>;
      const strings = (list: unknown) => (Array.isArray(list) ? list.filter((item): item is string => typeof item === "string") : []);
      return { order: strings(order), folded: strings(folded) };
    }
  } catch {
    // A damaged value is the same as none.
  }
  return { order: [], folded: [] };
}

export function saveLayout(layout: SidebarLayout): void {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(layout));
}

/** `keys`, in their default order, rearranged by the saved `order`; unknown keys keep their default places at the end. */
export function orderGroups(keys: readonly string[], order: readonly string[]): string[] {
  const known = order.filter((key) => keys.includes(key));
  return [...known, ...keys.filter((key) => !known.includes(key))];
}
