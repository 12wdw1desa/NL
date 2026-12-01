import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../i18n/I18n";
import { en, zhCN, type Locale } from "../i18n/messages";
import { createFakeToolsSource } from "./fake";
import { ToolsScreen } from "./ToolsScreen";

function renderTools(locale: Locale = "en") {
  const source = createFakeToolsSource(locale);
  render(
    <I18nProvider initial={locale}>
      <ToolsScreen source={source} />
    </I18nProvider>,
  );
  return { source };
}

describe("ToolsScreen", () => {
  it("groups toolsets by source and formats MCP servers as MCP(name) with status", () => {
    renderTools();
    expect(screen.getByRole("region", { name: en.tools.groups.builtin })).toBeTruthy();
    expect(screen.getByRole("region", { name: en.tools.groups.nl })).toBeTruthy();
    const mcp = screen.getByRole("region", { name: en.tools.groups.mcp });
    expect(within(mcp).getByText("MCP(github)")).toBeTruthy();
    expect(within(mcp).getByText(en.tools.mcpStatus.connected)).toBeTruthy();
    expect(within(mcp).getByText("MCP(calendar)")).toBeTruthy();
    expect(within(mcp).getByText(en.tools.mcpStatus.disconnected)).toBeTruthy();
    expect(screen.getByRole("region", { name: en.tools.groups.remote })).toBeTruthy();
  });

  it("toggles toolset state, changes policy, and updates per-tool settings when expanded", async () => {
    const user = userEvent.setup();
    const { source } = renderTools();

    const policySelect = screen.getByRole("combobox", { name: en.tools.policyFor("Files & Web") });
    await user.selectOptions(policySelect, "never");
    expect(source.toolsets().find((t) => t.id === "builtin-files")?.policy).toBe("never");

    const builtin = screen.getByRole("region", { name: en.tools.groups.builtin });
    await user.click(within(builtin).getByRole("button", { name: en.tools.toolCount(3) }));
    const writePolicy = screen.getByRole("combobox", { name: en.tools.policyFor("write_file") });
    await user.selectOptions(writePolicy, "always");
    expect(source.toolsets().find((t) => t.id === "builtin-files")?.tools.find((t) => t.id === "write_file")?.policy).toBe("always");
  });

  it("adds an external MCP server by command or URL", async () => {
    const user = userEvent.setup();
    renderTools();

    await user.click(screen.getByRole("button", { name: en.tools.addMcp }));
    await user.type(screen.getByRole("textbox", { name: en.tools.mcpNamePlaceholder }), "linear");
    await user.type(screen.getByRole("textbox", { name: en.tools.mcpEndpointPlaceholder }), "https://mcp.linear.app");
    await user.click(screen.getByRole("button", { name: en.tools.addConfirm }));

    expect(screen.getByText("MCP(linear)")).toBeTruthy();
  });

  it("renders in Simplified Chinese", () => {
    renderTools("zh-CN");
    expect(screen.getByRole("main", { name: zhCN.tools.title })).toBeTruthy();
    expect(screen.getByRole("region", { name: zhCN.tools.groups.mcp })).toBeTruthy();
  });
});
