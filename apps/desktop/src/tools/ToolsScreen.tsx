/**
 * The tools screen (UI design note, section 5): toolsets grouped by source
 * (built-in, installed NL toolsets, MCP servers shown as `MCP(name)` with
 * their status, and toolsets offered by other devices). Each toolset and
 * tool has an on/off switch and an approval policy (ask every time, always
 * allow, or never; T7). Local toolsets can be shared with other devices of
 * the account (S8).
 */

import { useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useI18n } from "../i18n/I18n";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";
import type { ToolPolicy, ToolsetEntry, ToolsetSourceKind, ToolsSource } from "./source";
import styles from "./ToolsScreen.module.css";

interface Props {
  source: ToolsSource;
}

const SOURCE_ORDER: readonly ToolsetSourceKind[] = ["builtin", "nl", "mcp", "remote"];

function displayName(entry: ToolsetEntry): string {
  return entry.source === "mcp" ? `MCP(${entry.name})` : entry.name;
}

export function ToolsScreen({ source }: Props) {
  const { t } = useI18n();
  const toolsets = useSyncExternalStore(source.subscribe, source.toolsets);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [addingMcp, setAddingMcp] = useState(false);
  const [mcpName, setMcpName] = useState("");
  const [mcpEndpoint, setMcpEndpoint] = useState("");

  const toggleExpand = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const submitMcp = () => {
    if (!mcpName.trim() || !mcpEndpoint.trim()) return;
    source.addMcpServer(mcpName, mcpEndpoint);
    setMcpName("");
    setMcpEndpoint("");
    setAddingMcp(false);
  };

  return (
    <main className={styles.screen} aria-label={t.tools.title}>
      <div className={styles.column}>
        <div className={styles.topRow}>
          <p className={styles.intro}>{t.tools.intro}</p>
          <Button size="sm" icon={<Plus aria-hidden />} onClick={() => setAddingMcp((v) => !v)}>
            {t.tools.addMcp}
          </Button>
        </div>

        {addingMcp && (
          <div className={styles.addForm} role="form" aria-label={t.tools.addMcp}>
            <div className={styles.addFields}>
              <input
                type="text"
                className={styles.input}
                placeholder={t.tools.mcpNamePlaceholder}
                aria-label={t.tools.mcpNamePlaceholder}
                value={mcpName}
                onChange={(event) => setMcpName(event.target.value)}
              />
              <input
                type="text"
                className={styles.input}
                placeholder={t.tools.mcpEndpointPlaceholder}
                aria-label={t.tools.mcpEndpointPlaceholder}
                value={mcpEndpoint}
                onChange={(event) => setMcpEndpoint(event.target.value)}
              />
            </div>
            <div className={styles.addActions}>
              <Button size="sm" variant="primary" onClick={submitMcp} disabled={!mcpName.trim() || !mcpEndpoint.trim()}>
                {t.tools.addConfirm}
              </Button>
              <Button size="sm" onClick={() => setAddingMcp(false)}>
                {t.tools.cancel}
              </Button>
            </div>
          </div>
        )}

        {SOURCE_ORDER.map((kind) => {
          const groupItems = toolsets.filter((entry) => entry.source === kind);
          if (groupItems.length === 0) return null;
          return (
            <section key={kind} className={styles.group} aria-label={t.tools.groups[kind]}>
              <h2 className={styles.groupHeading}>{t.tools.groups[kind]}</h2>
              <ul className={styles.list}>
                {groupItems.map((entry) => {
                  const title = displayName(entry);
                  const isOpen = Boolean(expanded[entry.id]);
                  return (
                    <li key={entry.id} className={styles.card}>
                      <div className={styles.cardHead}>
                        <div className={styles.titleRow}>
                          <span className={styles.title}>{title}</span>
                          {entry.mcpStatus && <span className={styles.badge}>{t.tools.mcpStatus[entry.mcpStatus]}</span>}
                          {entry.deviceName && <span className={styles.badge}>{entry.deviceName}</span>}
                        </div>
                        <div className={styles.controls}>
                          <select
                            className={styles.select}
                            aria-label={t.tools.policyFor(title)}
                            value={entry.policy}
                            onChange={(event) => source.setToolsetPolicy(entry.id, event.target.value as ToolPolicy)}
                          >
                            <option value="ask">{t.tools.policies.ask}</option>
                            <option value="always">{t.tools.policies.always}</option>
                            <option value="never">{t.tools.policies.never}</option>
                          </select>
                          <Switch
                            label={t.tools.enabledFor(title)}
                            checked={entry.enabled}
                            onChange={(checked) => source.setToolsetEnabled(entry.id, checked)}
                          />
                        </div>
                      </div>

                      <p className={styles.desc}>{entry.description}</p>
                      {entry.endpoint && <span className={styles.endpoint}>{entry.endpoint}</span>}

                      <div className={styles.cardFoot}>
                        {entry.tools.length > 0 ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={isOpen ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
                            aria-expanded={isOpen}
                            onClick={() => toggleExpand(entry.id)}
                          >
                            {t.tools.toolCount(entry.tools.length)}
                          </Button>
                        ) : (
                          <span />
                        )}
                        {entry.source !== "remote" && (
                          <Switch
                            label={t.tools.shareWithOthers}
                            checked={Boolean(entry.sharedWithOthers)}
                            onChange={(checked) => source.setSharedWithOthers(entry.id, checked)}
                          />
                        )}
                      </div>

                      {isOpen && entry.tools.length > 0 && (
                        <ul className={styles.toolsList}>
                          {entry.tools.map((tool) => (
                            <li key={tool.id} className={styles.toolRow}>
                              <div className={styles.toolInfo}>
                                <span className={styles.toolName}>{tool.name}</span>
                                <span className={styles.toolDesc}>{tool.description}</span>
                              </div>
                              <div className={styles.controls}>
                                <select
                                  className={styles.select}
                                  aria-label={t.tools.policyFor(tool.name)}
                                  value={tool.policy}
                                  onChange={(event) => source.setToolPolicy(entry.id, tool.id, event.target.value as ToolPolicy)}
                                >
                                  <option value="ask">{t.tools.policies.ask}</option>
                                  <option value="always">{t.tools.policies.always}</option>
                                  <option value="never">{t.tools.policies.never}</option>
                                </select>
                                <Switch
                                  label={t.tools.enabledFor(tool.name)}
                                  checked={tool.enabled}
                                  onChange={(checked) => source.setToolEnabled(entry.id, tool.id, checked)}
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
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
