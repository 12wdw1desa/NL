import { describe, expect, it } from "vitest";
import { currentQuiet, inQuietHours, isQuiet, quietUntil, setQuiet } from "./quiet";

const storage = () => {
  const store = new Map<string, string>();
  return { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
};
const at = (hours: number, minutes = 0) => new Date(2026, 11, 2, hours, minutes);

describe("do not disturb", () => {
  it("lasts an hour, or until 8 the next morning", () => {
    expect(quietUntil("hour", at(14))).toBe(at(15).getTime());
    expect(quietUntil("morning", at(23))).toBe(new Date(2026, 11, 3, 8).getTime());
    // Before 8 in the morning, "tomorrow morning" is this morning.
    expect(quietUntil("morning", at(2))).toBe(at(8).getTime());
    expect(quietUntil("off", at(14))).toBe(0);
  });

  it("holds from the tray's choice until it ends", () => {
    const store = storage();
    setQuiet("hour", at(14), store);
    expect(currentQuiet(at(14, 30), store)).toBe("hour");
    expect(currentQuiet(at(15, 1), store)).toBe("off");
    setQuiet("off", at(14, 40), store);
    expect(currentQuiet(at(14, 41), store)).toBe("off");
  });

  it("holds during quiet hours, including hours that run past midnight", () => {
    const night = { on: true, from: "23:00", to: "08:00" };
    expect(inQuietHours(at(23, 30), night)).toBe(true);
    expect(inQuietHours(at(7, 59), night)).toBe(true);
    expect(inQuietHours(at(8), night)).toBe(false);
    expect(inQuietHours(at(12), { on: true, from: "12:00", to: "13:00" })).toBe(true);
    expect(inQuietHours(at(23, 30), { ...night, on: false })).toBe(false);
    expect(isQuiet(at(12), night, storage())).toBe(false);
    expect(isQuiet(at(1), night, storage())).toBe(true);
  });
});
