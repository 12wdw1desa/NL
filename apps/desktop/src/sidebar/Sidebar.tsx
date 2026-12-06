/**
 * The main window's sidebar (UI design note, section 5): a row of actions
 * (New session for now), search, the live sessions, and the other screens.
 *
 * Sessions are short-lived (section 4.10): the list holds only live ones,
 * and an idle session leaves it when it archives itself. They are in groups:
 * Shared, the sessions every device can open, then one group per device,
 * named after it, with an offline device's sessions dimmed. *(user,
 * 2026-11-30)* A group folds from its heading, which then counts its
 * sessions, and the heading's menu moves the group up or down; both are
 * kept on this device (sidebarLayout.ts).
 *
 * Each row shows the title and one status line: what the session is doing,
 * that it waits for approval, for an answer, or for its device, or that it
 * is idle, with the archive countdown, and for a dispatched task, where it
 * came from. A row's menu holds the session's actions (section 4.15).
 */

import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Archive,
  ChevronDown,
  Brain,
  ChartColumn,
  Laptop,
  MonitorSmartphone,
  Search,
  Server,
  Settings,
  Smile,
  MessageCircleQuestionMark,
  ShieldQuestionMark,
  Smartphone,
  Speaker,
  WifiOff,
  Wrench,
} from "lucide-react";
import { NewSession } from "../app/TitleBar";
import { formatSpan } from "../conversation/format";
import type { SessionKind } from "../conversation/model";
import { useI18n } from "../i18n/I18n";
import type { Device, SessionSource, SessionSummary } from "../conversation/source";
import { ContextMenu, menuItem, type MenuEntry } from "@nl/ui/Menu";
import { SHARED, loadLayout, orderGroups, saveLayout, type SidebarLayout } from "./sidebarLayout";
import styles from "./Sidebar.module.css";

/** The screens of the main window besides a session (section 5). */
export type Screen = "session" | "archive" | "character" | "memory" | "tools" | "devices" | "usage" | "settings";

interface Props {
  source: SessionSource;
  /** The open session, when the session screen is shown. */
  selected: string | undefined;
  screen: Screen;
  onSelect: (id: string) => void;
  onScreen: (screen: Screen) => void;
  /** A session's actions, for its row's menu. */
  menuFor: (id: string) => readonly MenuEntry[];
  onNewSession: (kind: SessionKind) => void;
  /** This device's name, for New session's device-session choice. */
  deviceName: string;
}

/** A group of live sessions: Shared, or one device's. */
interface Group {
  key: string;
  title: string;
  device?: Device;
  sessions: SessionSummary[];
}

const DEVICE_ICONS: Record<Device["type"], ReactNode> = {
  computer: <Laptop aria-hidden />,
  phone: <Smartphone aria-hidden />,
  server: <Server aria-hidden />,
  speaker: <Speaker aria-hidden />,
};

export function Sidebar({ source, selected, screen, onSelect, onScreen, menuFor, onNewSession, deviceName }: Props) {
  const { t } = useI18n();
  const devices = useSyncExternalStore(source.subscribe, source.devices);
  const list = useSyncExternalStore(source.subscribe, source.list);
  const archive = useSyncExternalStore(source.subscribe, source.archive);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState(loadLayout);
  const needle = query.trim().toLowerCase();
  const matches = (item: SessionSummary) => item.title.toLowerCase().includes(needle);
  const current = (id: string) => screen === "session" && id === selected;

  // This device first, then the others as the account lists them.
  const byDevice = [...devices].sort((a, b) => Number(Boolean(b.self)) - Number(Boolean(a.self)));
  const all: Group[] = [
    { key: SHARED, title: t.sidebar.shared, sessions: list.filter((item) => item.kind === "shared" && matches(item)) },
    ...byDevice.map((device) => ({
      key: device.id,
      title: device.name,
      device,
      sessions: list.filter((item) => item.kind === "device" && item.deviceId === device.id && matches(item)),
    })),
  ];
  const order = orderGroups(all.map((group) => group.key), layout.order);
  const groups = order.map((key) => all.find((group) => group.key === key)!).filter((group) => group.sessions.length > 0);
  const change = (next: SidebarLayout) => {
    saveLayout(next);
    setLayout(next);
  };
  const toggle = (key: string) =>
    change({ ...layout, folded: layout.folded.includes(key) ? layout.folded.filter((k) => k !== key) : [...layout.folded, key] });
  // Moving swaps a group with its visible neighbour; groups with nothing to show keep their places.
  const move = (key: string, by: -1 | 1) => {
    const visible = groups.map((group) => group.key);
    const other = visible[visible.indexOf(key) + by];
    if (other === undefined) return;
    const next = [...order];
    const a = next.indexOf(key);
    const b = next.indexOf(other);
    [next[a], next[b]] = [next[b]!, next[a]!];
    change({ ...layout, order: next });
  };

  const nav: Array<{ screen: Screen; label: string; icon: ReactNode; count?: number }> = [
    { screen: "archive", label: t.sidebar.archive, icon: <Archive aria-hidden />, count: archive.length },
    { screen: "character", label: t.sidebar.character, icon: <Smile aria-hidden /> },
    { screen: "memory", label: t.sidebar.memory, icon: <Brain aria-hidden /> },
    { screen: "tools", label: t.sidebar.tools, icon: <Wrench aria-hidden /> },
    { screen: "devices", label: t.sidebar.devicesScreen, icon: <MonitorSmartphone aria-hidden /> },
    { screen: "usage", label: t.sidebar.usage, icon: <ChartColumn aria-hidden /> },
    { screen: "settings", label: t.sidebar.settings, icon: <Settings aria-hidden /> },
  ];

  return (
    <nav className={styles.sidebar} aria-label={t.sidebar.label}>
      <div className={styles.actions}>
        <NewSession onNewSession={onNewSession} deviceName={deviceName} />
      </div>
      <div className={styles.top}>
        <label className={styles.search}>
          <Search aria-hidden />
          <input
            type="search"
            placeholder={t.sidebar.search}
            aria-label={t.sidebar.search}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.list}>
        {groups.map((group, index) => {
          // A search shows matches inside folded groups too.
          const folded = !needle && layout.folded.includes(group.key);
          const { device } = group;
          const headingMenu = [
            menuItem(t.sidebar.moveUp, <ArrowUp />, () => move(group.key, -1), index === 0),
            menuItem(t.sidebar.moveDown, <ArrowDown />, () => move(group.key, 1), index === groups.length - 1),
          ];
          return (
            <section key={group.key} className={styles.group} aria-label={group.title} data-offline={device && !device.online ? true : undefined}>
              <ContextMenu entries={headingMenu}>
                <h2 className={styles.heading}>
                  <button
                    type="button"
                    className={styles.headingButton}
                    aria-expanded={!folded}
                    aria-label={folded ? t.sidebar.unfold(group.title) : t.sidebar.fold(group.title)}
                    onClick={() => toggle(group.key)}
                  >
                    <ChevronDown className={styles.chevron} aria-hidden />
                    {device && DEVICE_ICONS[device.type]}
                    <span className={styles.headingLabel}>{group.title}</span>
                    {device?.self && <span className={styles.tag}>{t.sidebar.thisDevice}</span>}
                    {device && !device.online && <span className={styles.tag}>{t.sidebar.offline}</span>}
                    {folded && <span className={styles.count}>{group.sessions.length}</span>}
                  </button>
                </h2>
              </ContextMenu>
              {!folded && (
                <ul>
                  {group.sessions.map((item) => (
                    <li key={item.id}>
                      <ContextMenu entries={menuFor(item.id)}>
                        <Row item={item} current={current(item.id)} onSelect={onSelect} />
                      </ContextMenu>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        {needle && groups.length === 0 && <p className={styles.empty}>{t.sidebar.noMatch}</p>}
      </div>
      <ul className={styles.nav}>
        {nav.map((entry) => (
          <li key={entry.screen}>
            <button
              type="button"
              className={styles.navItem}
              aria-current={screen === entry.screen ? "page" : undefined}
              onClick={() => onScreen(entry.screen)}
            >
              {entry.icon}
              <span className={styles.navLabel}>{entry.label}</span>
              {entry.count !== undefined && <span className={styles.count}>{entry.count}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Row({ item, current, onSelect }: { item: SessionSummary; current: boolean; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  const { status } = item;
  let line: ReactNode;
  switch (status.kind) {
    case "working":
      line = (
        <>
          <span className={styles.activity} aria-hidden />
          {status.text}
        </>
      );
      break;
    case "approval":
      line = (
        <>
          <ShieldQuestionMark className={styles.attention} aria-hidden />
          {t.sidebar.approval}
        </>
      );
      break;
    case "question":
      line = (
        <>
          <MessageCircleQuestionMark className={styles.attention} aria-hidden />
          {t.sidebar.question}
        </>
      );
      break;
    case "device":
      line = (
        <>
          <WifiOff aria-hidden />
          {t.sidebar.waitingForDevice}
        </>
      );
      break;
    case "idle":
      line = t.sidebar.idle(formatSpan(status.archivesInMinutes, t));
      break;
  }
  return (
    <button type="button" className={styles.item} aria-current={current ? "page" : undefined} onClick={() => onSelect(item.id)}>
      <span className={styles.itemTitle}>{item.title}</span>
      <span className={styles.itemMeta} data-status={status.kind}>
        {line}
        {item.from && <span className={styles.from}> · {t.sidebar.from(item.from.title)}</span>}
      </span>
    </button>
  );
}
