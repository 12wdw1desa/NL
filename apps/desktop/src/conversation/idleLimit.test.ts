import { describe, expect, it } from "vitest";
import { en } from "../i18n/messages";
import { formatSpan } from "./format";
import { AUTO_FALLBACK, DEFAULT_IDLE_LIMIT, parseIdleLimit, resolveIdleLimit } from "./idleLimit";

describe("the idle limit", () => {
  it("is Auto by default", () => {
    expect(DEFAULT_IDLE_LIMIT).toBe("auto");
  });

  it("resolves Auto to 5 minutes before the prompt cache expires", () => {
    expect(resolveIdleLimit("auto", 60)).toBe(55);
    expect(resolveIdleLimit("auto", 24 * 60)).toBe(24 * 60 - 5);
  });

  it("resolves Auto to 3 days when the cache lasts only 5 minutes, as Claude's does by default", () => {
    expect(resolveIdleLimit("auto", 5)).toBe(3 * 24 * 60);
    expect(resolveIdleLimit("auto", 3)).toBe(AUTO_FALLBACK);
  });

  it("keeps a chosen number of minutes whatever the cache", () => {
    expect(resolveIdleLimit(30, 5)).toBe(30);
    expect(resolveIdleLimit(7 * 24 * 60, 60)).toBe(7 * 24 * 60);
  });

  it("reads back what was stored, and anything else as the default", () => {
    expect(parseIdleLimit("auto")).toBe("auto");
    expect(parseIdleLimit("1440")).toBe(1440);
    expect(parseIdleLimit("45")).toBe("auto");
    expect(parseIdleLimit("nonsense")).toBe("auto");
    expect(parseIdleLimit(null)).toBe("auto");
  });

  it("shows spans in minutes, hours, or days", () => {
    expect(formatSpan(26, en)).toBe("26 min");
    expect(formatSpan(60, en)).toBe("1 hour");
    expect(formatSpan(24 * 60, en)).toBe("24 hours");
    expect(formatSpan(3 * 24 * 60, en)).toBe("3 days");
    expect(formatSpan(24 * 60 + 24 * 60, en)).toBe("2 days");
  });
});
