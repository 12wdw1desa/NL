import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../i18n/I18n";
import { en, zhCN, type Locale } from "../i18n/messages";
import { createFakeUsageSource } from "./fake";
import { UsageScreen } from "./UsageScreen";

function renderUsage(locale: Locale = "en", priced = true) {
  const source = createFakeUsageSource(locale, { priced });
  render(
    <I18nProvider initial={locale}>
      <UsageScreen source={source} />
    </I18nProvider>,
  );
}

describe("UsageScreen", () => {
  it("shows totals, cache hit rate, operator limits, and switches breakdowns", async () => {
    const user = userEvent.setup();
    renderUsage();
    expect(screen.getByText("1.42M")).toBeTruthy();
    expect(screen.getByText("84%")).toBeTruthy();
    expect(screen.getByText("$1.38")).toBeTruthy();
    expect(screen.getAllByRole("progressbar").length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("tab", { name: en.usage.tabs.device }));
    expect(screen.getByText("Desk PC")).toBeTruthy();
    expect(screen.getByText("Bookshelf")).toBeTruthy();

    await user.click(screen.getByRole("tab", { name: en.usage.tabs.work }));
    expect(screen.getByText(en.usage.workKinds.conversation)).toBeTruthy();
    expect(screen.getByText(en.usage.workKinds.memory)).toBeTruthy();
    expect(screen.getByText(en.usage.workKinds.tasks)).toBeTruthy();
    expect(screen.getByText(en.usage.workKinds.voice)).toBeTruthy();
  });

  it("hides cost when the operator has not set prices", () => {
    renderUsage("en", false);
    expect(screen.queryByText(en.usage.cost)).toBeNull();
  });

  it("renders in Simplified Chinese", () => {
    renderUsage("zh-CN");
    expect(screen.getByRole("main", { name: zhCN.usage.title })).toBeTruthy();
    expect(screen.getByRole("tab", { name: zhCN.usage.tabs.work })).toBeTruthy();
  });
});
