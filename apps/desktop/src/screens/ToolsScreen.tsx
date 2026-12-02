/**
 * Tools (UI design note, section 5, screen 6): toolsets grouped by source:
 * built in, installed NL toolsets, MCP servers (added by command or URL,
 * shown as `MCP(name)`, with their status), and toolsets other devices
 * offer. Each toolset turns on and off, and each tool asks every time, is
 * always allowed, or is never used. This device's toolsets also say whether
 * the account's other devices may use them.
 *
 * On scripted data for now (demo.ts); the behavior arrives in Stage 5.
 */

import { useState } from "react";
import { Box, Cable, ChevronDown, ChevronRight, MonitorSmartphone, Plus, Wrench } from "lucide-react";
import { useI18n } from "../i18n/I18n";
import { Button } from "@nl/ui/Button";
import { Switch } from "@nl/ui/Switch";
import type { Toolset, ToolsetSource, ToolPermission } from "./demo";
import { DemoBadge } from "./parts";
import styles from "./Screen.module.css";

const GROUPS: ReadonlyArray<{ source: ToolsetSource; icon: React.ReactNode }> = [
  { source: "builtin", icon: <Wrench aria-hidden /> },
  { source: "installed", icon: <Box aria-hidden /> },
  { source: "mcp", icon: <Cable aria-hidden /> },
  { source: "remote", icon: <MonitorSmartphone aria-hidden /> },
];

const PERMISSIONS: readonly ToolPermission[] = ["ask", "allow", "never"];

export function ToolsScreen({ toolsets: initial }: { toolsets: readonly Toolset[] }) {
  const { t } = useI18n();
  const texts = t.screens.tools;
  const [toolsets, setToolsets] = useState(initial);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set([initial[0]?.id ?? ""]));
  const update = (id: string, change: (toolset: Toolset) => Toolset) => setToolsets((list) => list.map((toolset) => (toolset.id === id ? change(toolset) : toolset)));
  const toggleOpen = (id: string) =>
    setOpen((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <main className={styles.screen} aria-label={t.sidebar.tools}>
      <div className={styles.column}>
        <div className={styles.top}>
          <p className={styles.intro}>{texts.intro}</p>
          <Button size="sm" icon={<Plus />}>
            {texts.addMcp}
          </Button>
        </div>
        <DemoBadge />
        {GROUPS.map(({ source, icon }) => {
          const group = toolsets.filter((toolset) => toolset.source === source);
          if (group.length === 0) return null;
          return (
            <section key={source} className={styles.section} aria-label={texts.groups[source]}>
              <h2 className={styles.heading}>
                {icon}
                {texts.groups[source]}
              </h2>
              <ul className={styles.card}>
                {group.map((toolset) => {
                  const expanded = open.has(toolset.id);
                  return (
                    <li key={toolset.id} className={`${styles.row} ${styles.wrap}`}>
                      <button
                        type="button"
                        className={`${styles.rowIcon} ${styles.expand}`}
                        aria-expanded={expanded}
                        aria-label={toolset.name}
                        onClick={() => toggleOpen(toolset.id)}
                      >
                        {expanded ? <ChevronDown /> : <ChevronRight />}
                      </button>
                      <div className={styles.rowMain}>
                        <span className={styles.rowTitle}>
                          {toolset.name}
                          {toolset.status && (
                            <span className={styles.tag} data-tone={toolset.status === "connected" ? "accent" : "danger"}>
                              {toolset.status === "connected" ? texts.connected : texts.failed}
                            </span>
                          )}
                        </span>
                        <span className={styles.meta}>
                          {toolset.device ? `${texts.onDevice(toolset.device)} · ` : ""}
                          {toolset.description} · {texts.tools(toolset.tools.length)}
                        </span>
                      </div>
                      <Switch label={texts.on(toolset.name)} hideLabel checked={toolset.on} onChange={(on) => update(toolset.id, (item) => ({ ...item, on }))} />
                      {expanded && (
                        <div className={styles.subrows}>
                          {toolset.tools.map((tool) => (
                            <div key={tool.name} className={styles.subrow}>
                              <code>{tool.name}</code>
                              <select
                                className={styles.select}
                                aria-label={tool.name}
                                value={tool.permission}
                                onChange={(event) =>
                                  update(toolset.id, (item) => ({
                                    ...item,
                                    tools: item.tools.map((each) => (each.name === tool.name ? { ...each, permission: event.target.value as ToolPermission } : each)),
                                  }))
                                }
                              >
                                {PERMISSIONS.map((permission) => (
                                  <option key={permission} value={permission}>
                                    {texts.permissions[permission]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                          {toolset.shared !== undefined && (
                            <div className={styles.subrow}>
                              <Switch label={texts.shared} checked={toolset.shared} onChange={(shared) => update(toolset.id, (item) => ({ ...item, shared }))} />
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
