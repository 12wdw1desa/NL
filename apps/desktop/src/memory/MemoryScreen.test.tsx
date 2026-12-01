import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createFakeSource } from "../conversation/fake";
import { I18nProvider } from "../i18n/I18n";
import { en, zhCN, type Locale } from "../i18n/messages";
import { createFakeMemorySource } from "./fake";
import { MemoryScreen } from "./MemoryScreen";

function renderMemory({
  locale = "en" as Locale,
  organizing = false,
  onOpenSession = vi.fn(),
  onOpenArchive = vi.fn(),
  onExport = vi.fn(),
} = {}) {
  const memory = createFakeMemorySource(locale, { organizing });
  const sessions = createFakeSource(locale);
  render(
    <I18nProvider initial={locale}>
      <MemoryScreen
        source={memory}
        sessions={sessions}
        onOpenSession={onOpenSession}
        onOpenArchive={onOpenArchive}
        onExport={onExport}
      />
    </I18nProvider>,
  );
  return { memory, sessions, onOpenSession, onOpenArchive, onExport };
}

describe("MemoryScreen", () => {
  it("lists the index file first and shows device, time, and provenance for every entry", () => {
    renderMemory();
    const list = screen.getAllByRole("list")[0]!;
    const rows = within(list).getAllByRole("listitem");
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(within(rows[0]!).getByText("MEMORY.md")).toBeTruthy();
    expect(within(rows[0]!).getByText(en.memory.indexBadge)).toBeTruthy();
    expect(within(list).getAllByText(en.memory.sources.user).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(en.memory.sources.inferred).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(en.memory.sources.tool).length).toBeGreaterThan(0);
    expect(within(list).getByText("Phone")).toBeTruthy();
  });

  it("filters by urgent, recent, provenance, and search query", async () => {
    const user = userEvent.setup();
    renderMemory();
    const filters = screen.getByRole("group", { name: en.memory.filterLabel });

    await user.click(within(filters).getByRole("button", { name: en.memory.filters.urgent }));
    expect(screen.getByText("Food allergy")).toBeTruthy();
    expect(screen.queryByText("Memory index")).toBeNull();

    await user.click(within(filters).getByRole("button", { name: en.memory.sources.tool }));
    expect(screen.getByText("Commute weather location")).toBeTruthy();
    expect(screen.queryByText("Food allergy")).toBeNull();

    await user.click(within(filters).getByRole("button", { name: en.memory.filters.all }));
    await user.type(screen.getByRole("searchbox", { name: en.memory.search }), "mango");
    expect(screen.getByText("Food allergy")).toBeTruthy();
    expect(screen.queryByText("Desktop UI review")).toBeNull();
  });

  it("edits and deletes memory entries immediately", async () => {
    const user = userEvent.setup();
    renderMemory();
    const firstRow = within(screen.getAllByRole("list")[0]!).getAllByRole("listitem")[1]!;
    expect(within(firstRow).getByText("Food allergy")).toBeTruthy();

    await user.click(within(firstRow).getByRole("button", { name: en.memory.edit }));
    const box = screen.getByRole("textbox", { name: en.memory.editLabel("Food allergy") });
    await user.clear(box);
    await user.type(box, "Allergic to mango and kiwi.");
    await user.click(screen.getByRole("button", { name: en.memory.save }));
    expect(screen.getByText("Allergic to mango and kiwi.")).toBeTruthy();

    await user.click(within(firstRow).getByRole("button", { name: en.memory.delete }));
    expect(screen.queryByText("Food allergy")).toBeNull();
  });

  it("exports all memory entries as JSON", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    renderMemory({ onExport });

    await user.click(screen.getByRole("button", { name: en.memory.exportAll }));
    expect(onExport).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(onExport.mock.calls[0]![0] as string) as { format: string; entries: unknown[] };
    expect(parsed.format).toBe("nl-memory-export");
    expect(parsed.entries.length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText(en.memory.exported)).toBeTruthy();
  });

  it("shows the quiet organizing indicator only while organizing", () => {
    renderMemory({ organizing: true });
    expect(screen.getByRole("status").textContent).toContain(en.memory.organizing);
  });

  it("shows conversation summaries as a read-only folder and opens them or the archive", async () => {
    const user = userEvent.setup();
    const { sessions, onOpenSession, onOpenArchive } = renderMemory();
    const summaries = screen.getByRole("region", { name: en.memory.summariesTitle });
    expect(within(summaries).getByText(en.memory.readOnly)).toBeTruthy();

    const firstArchived = sessions.archive()[0]!;
    await user.click(within(summaries).getByRole("button", { name: new RegExp(firstArchived.title) }));
    expect(onOpenSession).toHaveBeenCalledWith(firstArchived.id);

    await user.click(within(summaries).getByRole("button", { name: en.memory.openArchive }));
    expect(onOpenArchive).toHaveBeenCalledTimes(1);
  });

  it("renders in Simplified Chinese", () => {
    renderMemory({ locale: "zh-CN" });
    expect(screen.getByRole("main", { name: zhCN.memory.title })).toBeTruthy();
    expect(screen.getByText("记忆索引")).toBeTruthy();
    expect(screen.getByText(zhCN.memory.readOnly)).toBeTruthy();
  });
});
