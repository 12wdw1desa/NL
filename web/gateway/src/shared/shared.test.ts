import { describe, expect, it } from "vitest";
import { fromDraft } from "../admin/LimitsScreen";
import { fakeAdminGateway, fakeUserGateway, FAKE_KEYS } from "./fake";
import { formatAgo } from "./format";
import { catalogs } from "./messages";

/** Every key path of a catalog, functions as leaves. */
function paths(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];
  return Object.entries(value).flatMap(([key, child]) => paths(child, `${prefix}.${key}`));
}

describe("the sites' catalogs", () => {
  it("have the same texts in both languages", () => {
    expect(paths(catalogs["zh-CN"])).toEqual(paths(catalogs.en));
  });
});

describe("formatAgo", () => {
  const now = Date.parse("2026-12-02T12:00:00Z");
  it("says how long ago in the largest whole unit", () => {
    expect(formatAgo("2026-12-02T11:57:00Z", "en", now)).toBe("3 minutes ago");
    expect(formatAgo("2026-12-02T10:00:00Z", "en", now)).toBe("2 hours ago");
    expect(formatAgo("2026-12-01T12:00:00Z", "en", now)).toBe("yesterday");
    expect(formatAgo("2026-12-02T12:00:00Z", "en", now)).toBe("now");
  });
});

describe("limit drafts", () => {
  it("read empty fields as no limit and refuse anything but whole numbers", () => {
    expect(fromDraft({ tokensPerDay: "3,000,000", tokensPerMonth: "", requestsPerMinute: "60", devices: " 8 " })).toEqual({
      tokensPerDay: 3_000_000,
      tokensPerMonth: null,
      requestsPerMinute: 60,
      devices: 8,
    });
    expect(fromDraft({ tokensPerDay: "1.5", tokensPerMonth: "", requestsPerMinute: "", devices: "" })).toBeNull();
    expect(fromDraft({ tokensPerDay: "-1", tokensPerMonth: "", requestsPerMinute: "", devices: "" })).toBeNull();
  });
});

describe("the fake gateway", () => {
  it("renames and removes devices, and their announcements with them", async () => {
    const gateway = fakeUserGateway("en");
    const [announcement] = await gateway.announcements();
    await gateway.renameDevice(announcement!.device, "Kitchen buddy");
    expect((await gateway.announcements())[0]!.deviceName).toBe("Kitchen buddy");
    await gateway.removeDevice(announcement!.device);
    expect(await gateway.announcements()).toEqual([]);
    expect((await gateway.devices()).some((device) => device.id === announcement!.device)).toBe(false);
  });

  it("never gives a provider key back, only its last four characters", async () => {
    const gateway = fakeAdminGateway("en");
    await gateway.addKey("Spare", "sk-secret-value-9z8y");
    const keys = await gateway.keys();
    expect(keys.at(-1)!.hint).toBe("9z8y");
    expect(JSON.stringify(keys)).not.toContain("secret-value");
  });

  it("remembers that setup ran, and signs the operator in", async () => {
    const gateway = fakeAdminGateway("en");
    expect(await gateway.isSetUp()).toBe(false);
    await gateway.setUp({ name: "Op", email: "op@example.org", password: "12345678", deepseekKey: "sk-abcdefgh", policy: "closed" });
    expect(localStorage.getItem(FAKE_KEYS.setUp)).toBe("1");
    expect(await fakeAdminGateway("en").isSetUp()).toBe(true);
    expect(await gateway.session()).toBe(true);
    expect((await gateway.overview()).policy).toBe("closed");
    sessionStorage.clear();
  });
});
