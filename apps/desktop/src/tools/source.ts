/**
 * The tools screen's seam (UI design note, section 5; architecture
 * invariants M6, S8, T7, T8). Stage 1 backs this with a scripted fake;
 * Stage 5 wires it to the local toolset catalog, external MCP servers, and
 * the gateway's remote capability registry.
 */

/** Approval policy for a toolset or individual tool (T7). */
export type ToolPolicy = "ask" | "always" | "never";

/** Where a toolset comes from (UI design note, section 5). */
export type ToolsetSourceKind = "builtin" | "nl" | "mcp" | "remote";

/** Connection status for an external MCP server (T8). */
export type McpStatus = "connected" | "disconnected" | "error";

export interface ToolItem {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  policy: ToolPolicy;
}

export interface ToolsetEntry {
  id: string;
  /** Display name; MCP servers are formatted as `MCP(name)` in the UI. */
  name: string;
  source: ToolsetSourceKind;
  description: string;
  enabled: boolean;
  policy: ToolPolicy;
  /** Whether other devices of this account may call this local toolset (S8). */
  sharedWithOthers?: boolean;
  /** For MCP servers: command or URL and connection state. */
  endpoint?: string;
  mcpStatus?: McpStatus;
  /** For remote toolsets: the device offering it. */
  deviceName?: string;
  tools: readonly ToolItem[];
}

export interface ToolsSource {
  subscribe(listener: () => void): () => void;
  toolsets(): readonly ToolsetEntry[];
  setToolsetEnabled(id: string, enabled: boolean): void;
  setToolsetPolicy(id: string, policy: ToolPolicy): void;
  setSharedWithOthers(id: string, shared: boolean): void;
  setToolEnabled(toolsetId: string, toolId: string, enabled: boolean): void;
  setToolPolicy(toolsetId: string, toolId: string, policy: ToolPolicy): void;
  addMcpServer(name: string, endpoint: string): void;
}
