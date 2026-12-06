import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Tooltip } from "radix-ui";
import { describe, expect, it, vi } from "vitest";
import { createFakeSource } from "../conversation/fake";
import { I18nProvider } from "../i18n/I18n";
import { en, zhCN } from "../i18n/messages";
import { CharacterScreen } from "./CharacterScreen";
import { demoData } from "./demo";
import { DevicesScreen } from "./DevicesScreen";
import { FirstRun } from "./FirstRun";
import { MemoryScreen } from "./MemoryScreen";
import { ToolsScreen } from "./ToolsScreen";
import { UsageScreen } from "./UsageScreen";

const demo = demoData("en");
const inEnglish = (node: ReactNode) =>
  render(
    <I18nProvider initial="en">
      <Tooltip.Provider>{node}</Tooltip.Provider>
    </I18nProvider>,
  );

describe("the demonstration data", () => {
  it("has the same shape in both languages", () => {
    const zh = demoData("zh-CN");
    expect(zh.memory.entries.map((entry) => entry.source)).toEqual(demo.memory.entries.map((entry) => entry.source));
    expect(zh.toolsets.map((toolset) => toolset.id)).toEqual(demo.toolsets.map((toolset) => toolset.id));
    expect(Object.keys(zh.devices)).toEqual(Object.keys(demo.devices));
    expect(zh.usage.days).toEqual(demo.usage.days);
  });

  it("knows every device of the session fake", () => {
    const devices = createFakeSource("en").devices();
    for (const device of devices) expect(demo.devices[device.id]).toBeDefined();
  });
});

describe("MemoryScreen", () => {
  it("lists entries with their source, filters them, and deletes one", async () => {
    const user = userEvent.setup();
    inEnglish(<MemoryScreen {...demo.memory} />);
    const list = screen.getByRole("list", { name: en.sidebar.memory });
    expect(within(list).getAllByRole("listitem")).toHaveLength(demo.memory.entries.length);
    await user.click(screen.getByRole("button", { name: en.screens.memory.filters.tool }));
    const tools = demo.memory.entries.filter((entry) => entry.source === "tool");
    expect(within(list).getAllByRole("listitem")).toHaveLength(tools.length);
    await user.click(within(list).getAllByRole("button", { name: en.screens.memory.delete })[0]!);
    expect(within(list).getAllByRole("listitem")).toHaveLength(tools.length - 1);
  });

  it("searches and edits an entry in place", async () => {
    const user = userEvent.setup();
    inEnglish(<MemoryScreen {...demo.memory} />);
    await user.type(screen.getByRole("searchbox", { name: en.screens.memory.search }), "coriander");
    const list = screen.getByRole("list", { name: en.sidebar.memory });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    await user.click(within(list).getByRole("button", { name: en.screens.memory.edit }));
    const field = within(list).getByRole("textbox", { name: en.screens.memory.edit });
    await user.clear(field);
    await user.type(field, "Likes coriander now{Enter}");
    expect(within(list).getByText("Likes coriander now")).toBeTruthy();
  });
});

describe("ToolsScreen", () => {
  it("groups toolsets by source and switches individual tools and toolsets independently", async () => {
    const user = userEvent.setup();
    inEnglish(<ToolsScreen toolsets={demo.toolsets} />);
    for (const group of Object.values(en.screens.tools.groups)) expect(screen.getByRole("region", { name: group })).toBeTruthy();
    const shell = screen.getByRole("switch", { name: en.screens.tools.on("Shell") });
    expect(shell.getAttribute("aria-checked")).toBe("true");
    await user.click(shell);
    expect(shell.getAttribute("aria-checked")).toBe("false");
    // The first toolset starts open, with a switch for each tool.
    const write = screen.getByRole("switch", { name: en.screens.tools.on("write_file") });
    expect(write.getAttribute("aria-checked")).toBe("false");
    await user.click(write);
    expect(write.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: en.screens.tools.on("Files") }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: en.screens.tools.on("delete_file") }).getAttribute("aria-checked")).toBe("false");
  });
});

describe("DevicesScreen", () => {
  it("lists every device with its state, and removes one at once", async () => {
    const user = userEvent.setup();
    const source = createFakeSource("en");
    inEnglish(<DevicesScreen devices={source.devices()} sessions={source.list()} details={demo.devices} />);
    const list = screen.getByRole("list", { name: en.sidebar.devicesScreen });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(source.devices().length);
    // This device cannot be removed from itself.
    expect(within(rows[0]!).queryByRole("button", { name: en.screens.devices.remove })).toBeNull();
    await user.click(within(rows[1]!).getByRole("button", { name: en.screens.devices.remove }));
    expect(within(list).getAllByRole("listitem")).toHaveLength(source.devices().length - 1);
  });
});

describe("UsageScreen", () => {
  it("shows today's figures, the month against its limit, and the days as a chart or a table", async () => {
    const user = userEvent.setup();
    inEnglish(<UsageScreen data={demo.usage} />);
    expect(screen.getByText("82%")).toBeTruthy();
    expect(screen.getByRole("meter", { name: en.screens.usage.month }).getAttribute("aria-valuenow")).toBe(String(demo.usage.month.used));
    const bars = screen.getByRole("list", { name: en.screens.usage.daily });
    expect(within(bars).getAllByRole("listitem")).toHaveLength(14);
    await user.click(screen.getByRole("button", { name: en.screens.usage.table }));
    expect(screen.getAllByRole("row")).toHaveLength(15);
  });
});

describe("CharacterScreen", () => {
  it("shows the character in use and switches packs", async () => {
    const user = userEvent.setup();
    inEnglish(<CharacterScreen packs={demo.packs} />);
    expect(screen.getByRole("heading", { name: "Dafeiyu" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: en.screens.character.use }));
    expect(screen.getByRole("heading", { name: "The ball" })).toBeTruthy();
  });
});

describe("FirstRun", () => {
  it("walks through every step, switching the language on the first, and finishes", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    inEnglish(<FirstRun gateway={demo.gateway} deviceName="My laptop" onDone={onDone} />);
    await user.click(screen.getByRole("radio", { name: "简体中文" }));
    const steps = zhCN.screens.firstRun;
    expect(screen.getByText(steps.step(1, 6))).toBeTruthy();
    for (let step = 1; step < 6; step++) await user.click(screen.getByRole("button", { name: steps.next }));
    expect(screen.getByText(steps.permissions)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: steps.start }));
    expect(onDone).toHaveBeenCalled();
  });

  it("says that the character is an AI and who can read what the gateway stores", async () => {
    const user = userEvent.setup();
    inEnglish(<FirstRun gateway={demo.gateway} deviceName="My laptop" onDone={() => {}} />);
    for (let step = 0; step < 4; step++) await user.click(screen.getByRole("button", { name: en.screens.firstRun.next }));
    for (const point of en.screens.firstRun.meetPoints) expect(screen.getByText(point)).toBeTruthy();
  });
});
