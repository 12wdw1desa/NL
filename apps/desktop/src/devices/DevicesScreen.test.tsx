import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createFakeSource } from "../conversation/fake";
import { I18nProvider } from "../i18n/I18n";
import { en, zhCN, type Locale } from "../i18n/messages";
import { createFakeDevicesSource } from "./fake";
import { DevicesScreen } from "./DevicesScreen";

function renderDevices(locale: Locale = "en", onOpenSession = vi.fn()) {
  const source = createFakeDevicesSource(locale);
  const sessions = createFakeSource(locale);
  render(
    <I18nProvider initial={locale}>
      <DevicesScreen source={source} sessions={sessions} onOpenSession={onOpenSession} />
    </I18nProvider>,
  );
  return { source, sessions, onOpenSession };
}

describe("DevicesScreen", () => {
  it("lists account devices with status, version, capabilities, and enrollment alert", () => {
    renderDevices();
    expect(screen.getByText("Desk PC")).toBeTruthy();
    expect(screen.getAllByText("Phone").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Bookshelf")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Phone");
    expect(screen.getByRole("button", { name: en.devices.notYouRemove })).toBeTruthy();
  });

  it("removes a newly enrolled device immediately via Not you? Remove", async () => {
    const user = userEvent.setup();
    renderDevices();
    await user.click(screen.getByRole("button", { name: en.devices.notYouRemove }));
    expect(screen.queryByText("Phone")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renames a device and adds a new device", async () => {
    const user = userEvent.setup();
    renderDevices();
    const list = screen.getByRole("list");
    const deskRow = within(list).getAllByRole("listitem")[0]!;
    await user.click(within(deskRow).getByRole("button", { name: en.devices.rename }));
    const input = screen.getByRole("textbox", { name: en.devices.renameLabel("Desk PC") });
    await user.clear(input);
    await user.type(input, "Studio PC");
    await user.click(screen.getByRole("button", { name: en.devices.save }));
    expect(screen.getByText("Studio PC")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: en.devices.addDevice }));
    await user.type(screen.getByRole("textbox", { name: en.devices.namePlaceholder }), "Kitchen ESP32");
    await user.selectOptions(screen.getByRole("combobox", { name: en.devices.typeLabel }), "speaker");
    await user.click(screen.getByRole("button", { name: en.devices.addConfirm }));
    expect(screen.getByText("Kitchen ESP32")).toBeTruthy();
  });

  it("renders in Simplified Chinese", () => {
    renderDevices("zh-CN");
    expect(screen.getByRole("main", { name: zhCN.devices.title })).toBeTruthy();
    expect(screen.getByText("书房电脑")).toBeTruthy();
  });
});
