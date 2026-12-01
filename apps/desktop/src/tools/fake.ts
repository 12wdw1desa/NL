/**
 * Scripted fake toolset catalog for Stage 1 (E2). Covers all four source
 * groups from UI design note section 5 (built-in, installed NL toolsets,
 * MCP servers, and toolsets offered by other devices) in both languages.
 */

import type { Locale } from "../i18n/messages";
import type { ToolPolicy, ToolsetEntry, ToolsSource } from "./source";

function initialToolsets(locale: Locale): ToolsetEntry[] {
  if (locale === "zh-CN") {
    return [
      {
        id: "builtin-files",
        name: "文件与网页",
        source: "builtin",
        description: "内置基础文件读写与网页检索能力。",
        enabled: true,
        policy: "ask",
        sharedWithOthers: true,
        tools: [
          { id: "read_file", name: "read_file", description: "读取工作区或共享文件。", enabled: true, policy: "always" },
          { id: "write_file", name: "write_file", description: "修改或创建本地文件。", enabled: true, policy: "ask" },
          { id: "web_fetch", name: "web_fetch", description: "抓取公开网页正文。", enabled: true, policy: "always" },
        ],
      },
      {
        id: "nl-notes",
        name: "笔记整理",
        source: "nl",
        description: "已安装的 NL 工具集，用于整理本地 Markdown 笔记。",
        enabled: true,
        policy: "always",
        sharedWithOthers: false,
        tools: [
          { id: "notes_search", name: "notes.search", description: "按关键字检索本地笔记。", enabled: true, policy: "always" },
          { id: "notes_append", name: "notes.append", description: "向指定笔记追加条目。", enabled: true, policy: "ask" },
        ],
      },
      {
        id: "mcp-github",
        name: "github",
        source: "mcp",
        description: "外部 MCP 服务，读写仓库、Issue 与 PR。",
        enabled: true,
        policy: "ask",
        sharedWithOthers: true,
        endpoint: "npx -y @modelcontextprotocol/server-github",
        mcpStatus: "connected",
        tools: [
          { id: "gh_issues", name: "list_issues", description: "列出仓库的开放 Issue。", enabled: true, policy: "always" },
          { id: "gh_pr", name: "create_pull_request", description: "发起新的 Pull Request。", enabled: true, policy: "ask" },
        ],
      },
      {
        id: "mcp-calendar",
        name: "calendar",
        source: "mcp",
        description: "外部日历 MCP 服务。",
        enabled: false,
        policy: "ask",
        sharedWithOthers: false,
        endpoint: "https://calendar.example.local/mcp",
        mcpStatus: "disconnected",
        tools: [
          { id: "cal_list", name: "list_events", description: "查看近期日程。", enabled: true, policy: "always" },
        ],
      },
      {
        id: "remote-bookshelf",
        name: "书架 · 环境与灯光",
        source: "remote",
        description: "由其他设备提供的远程工具集，按该设备的策略执行。",
        enabled: true,
        policy: "ask",
        deviceName: "书架",
        tools: [
          { id: "sensor_temp", name: "room.temperature", description: "读取室内温湿度。", enabled: true, policy: "always" },
          { id: "lamp_toggle", name: "lamp.set", description: "切换书桌台灯开关。", enabled: true, policy: "ask" },
        ],
      },
    ];
  }

  return [
    {
      id: "builtin-files",
      name: "Files & Web",
      source: "builtin",
      description: "Core local file access and public web fetch.",
      enabled: true,
      policy: "ask",
      sharedWithOthers: true,
      tools: [
        { id: "read_file", name: "read_file", description: "Read a workspace or shared file.", enabled: true, policy: "always" },
        { id: "write_file", name: "write_file", description: "Create or modify a local file.", enabled: true, policy: "ask" },
        { id: "web_fetch", name: "web_fetch", description: "Fetch public web page text.", enabled: true, policy: "always" },
      ],
    },
    {
      id: "nl-notes",
      name: "Notes",
      source: "nl",
      description: "Installed NL toolset for searching and appending local Markdown notes.",
      enabled: true,
      policy: "always",
      sharedWithOthers: false,
      tools: [
        { id: "notes_search", name: "notes.search", description: "Search local notes by keyword.", enabled: true, policy: "always" },
        { id: "notes_append", name: "notes.append", description: "Append an entry to a note.", enabled: true, policy: "ask" },
      ],
    },
    {
      id: "mcp-github",
      name: "github",
      source: "mcp",
      description: "External MCP server for repositories, issues, and pull requests.",
      enabled: true,
      policy: "ask",
      sharedWithOthers: true,
      endpoint: "npx -y @modelcontextprotocol/server-github",
      mcpStatus: "connected",
      tools: [
        { id: "gh_issues", name: "list_issues", description: "List open repository issues.", enabled: true, policy: "always" },
        { id: "gh_pr", name: "create_pull_request", description: "Open a new pull request.", enabled: true, policy: "ask" },
      ],
    },
    {
      id: "mcp-calendar",
      name: "calendar",
      source: "mcp",
      description: "External calendar MCP server.",
      enabled: false,
      policy: "ask",
      sharedWithOthers: false,
      endpoint: "https://calendar.example.local/mcp",
      mcpStatus: "disconnected",
      tools: [
        { id: "cal_list", name: "list_events", description: "View upcoming calendar events.", enabled: true, policy: "always" },
      ],
    },
    {
      id: "remote-bookshelf",
      name: "Bookshelf · Room & Lamp",
      source: "remote",
      description: "Remote toolset offered by another device under its own policy.",
      enabled: true,
      policy: "ask",
      deviceName: "Bookshelf",
      tools: [
        { id: "sensor_temp", name: "room.temperature", description: "Read room temperature and humidity.", enabled: true, policy: "always" },
        { id: "lamp_toggle", name: "lamp.set", description: "Toggle the desk lamp.", enabled: true, policy: "ask" },
      ],
    },
  ];
}

export function createFakeToolsSource(locale: Locale): ToolsSource {
  let items: readonly ToolsetEntry[] = initialToolsets(locale);
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const update = (id: string, fn: (entry: ToolsetEntry) => ToolsetEntry) => {
    items = items.map((entry) => (entry.id === id ? fn(entry) : entry));
    emit();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toolsets() {
      return items;
    },
    setToolsetEnabled(id, enabled) {
      update(id, (entry) => ({ ...entry, enabled }));
    },
    setToolsetPolicy(id, policy: ToolPolicy) {
      update(id, (entry) => ({ ...entry, policy }));
    },
    setSharedWithOthers(id, shared) {
      update(id, (entry) => ({ ...entry, sharedWithOthers: shared }));
    },
    setToolEnabled(toolsetId, toolId, enabled) {
      update(toolsetId, (entry) => ({
        ...entry,
        tools: entry.tools.map((tool) => (tool.id === toolId ? { ...tool, enabled } : tool)),
      }));
    },
    setToolPolicy(toolsetId, toolId, policy: ToolPolicy) {
      update(toolsetId, (entry) => ({
        ...entry,
        tools: entry.tools.map((tool) => (tool.id === toolId ? { ...tool, policy } : tool)),
      }));
    },
    addMcpServer(name, endpoint) {
      const cleanName = name.trim();
      const cleanEndpoint = endpoint.trim();
      if (!cleanName || !cleanEndpoint) return;
      const next: ToolsetEntry = {
        id: `mcp-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${items.length + 1}`,
        name: cleanName,
        source: "mcp",
        description: cleanEndpoint,
        enabled: true,
        policy: "ask",
        sharedWithOthers: false,
        endpoint: cleanEndpoint,
        mcpStatus: "connected",
        tools: [],
      };
      items = [...items, next];
      emit();
    },
  };
}
