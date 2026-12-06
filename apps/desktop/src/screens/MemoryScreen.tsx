/**
 * Memory (UI design note, section 5, screen 5): the memory files as a list
 * headed by the index file. Each entry shows its text, when and on which
 * device it was written, and its source: said by the user, inferred by the
 * character, or returned by a tool (T10). Search, filters (recent, urgent,
 * by source), edit, delete, and export everything; the summaries are a
 * read-only folder, and a quiet line shows while memory is being organized.
 *
 * On scripted data for now (demo.ts): editing and deleting change only what
 * this screen shows.
 */

import { useState } from "react";
import { BookOpen, Bot, Download, FolderLock, Pencil, Search, Trash2, User, Wrench } from "lucide-react";
import { useI18n } from "../i18n/I18n";
import { Button, IconButton } from "@nl/ui/Button";
import type { MemoryEntry, MemorySource } from "./demo";
import { DemoBadge } from "./parts";
import styles from "./Screen.module.css";

type Filter = "all" | "recent" | "urgent" | MemorySource;

const FILTERS: readonly Filter[] = ["all", "recent", "urgent", "user", "character", "tool"];
/** Recent: the newest few entries, as the list is newest first. */
const RECENT = 3;

const SOURCE_ICONS: Record<MemorySource, React.ReactNode> = {
  user: <User aria-hidden />,
  character: <Bot aria-hidden />,
  tool: <Wrench aria-hidden />,
};

interface Props {
  index: string;
  entries: readonly MemoryEntry[];
  summaries: number;
}

export function MemoryScreen({ index, entries: initial, summaries }: Props) {
  const { t } = useI18n();
  const texts = t.screens.memory;
  const [entries, setEntries] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const needle = query.trim().toLowerCase();
  const shown = entries.filter((entry, position) => {
    if (needle && !entry.text.toLowerCase().includes(needle)) return false;
    if (filter === "recent") return position < RECENT;
    if (filter === "urgent") return entry.urgent === true;
    if (filter === "all") return true;
    return entry.source === filter;
  });
  const save = () => {
    if (!editing) return;
    setEntries((list) => list.map((entry) => (entry.id === editing.id ? { ...entry, text: editing.text } : entry)));
    setEditing(null);
  };

  return (
    <main className={styles.screen} aria-label={t.sidebar.memory}>
      <div className={styles.column}>
        <div className={styles.top}>
          <p className={styles.intro}>{texts.intro}</p>
          <Button size="sm" icon={<Download />}>
            {texts.export}
          </Button>
        </div>
        <DemoBadge />
        <div className={styles.notice} role="status">
          <BookOpen aria-hidden />
          <span>
            <strong>{texts.index}</strong> · {index}
          </span>
        </div>
        <label className={styles.search}>
          <Search aria-hidden />
          <input type="search" placeholder={texts.search} aria-label={texts.search} autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div className={styles.chips} role="group" aria-label={texts.search}>
          {FILTERS.map((option) => (
            <button key={option} type="button" className={styles.chip} data-state={filter === option ? "on" : "off"} aria-pressed={filter === option} onClick={() => setFilter(option)}>
              {texts.filters[option]}
            </button>
          ))}
        </div>
        <ul className={styles.card} aria-label={t.sidebar.memory}>
          {shown.length === 0 && <li className={styles.empty}>{texts.empty}</li>}
          {shown.map((entry) => (
            <li key={entry.id} className={styles.row}>
              <span className={styles.rowIcon} title={texts.sources[entry.source]}>
                {SOURCE_ICONS[entry.source]}
              </span>
              <div className={styles.rowMain}>
                {editing?.id === entry.id ? (
                  <input
                    className={styles.select}
                    aria-label={texts.edit}
                    value={editing.text}
                    autoFocus
                    onChange={(event) => setEditing({ id: entry.id, text: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") save();
                      if (event.key === "Escape") setEditing(null);
                    }}
                    onBlur={save}
                  />
                ) : (
                  <span>{entry.text}</span>
                )}
                <span className={styles.meta}>
                  {texts.sources[entry.source]} · {entry.device} · {entry.when}
                  {entry.urgent && (
                    <span className={styles.tag} data-tone="warning">
                      {texts.urgent}
                    </span>
                  )}
                </span>
              </div>
              <div className={styles.actions}>
                <IconButton label={texts.edit} size="sm" onClick={() => setEditing({ id: entry.id, text: entry.text })}>
                  <Pencil />
                </IconButton>
                <IconButton label={texts.delete} size="sm" onClick={() => setEntries((list) => list.filter((item) => item.id !== entry.id))}>
                  <Trash2 />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
        <div className={styles.row}>
          <span className={styles.rowIcon}>
            <FolderLock aria-hidden />
          </span>
          <span className={styles.rowMain}>{texts.summaries(summaries)}</span>
        </div>
        <p className={styles.meta} role="status">
          {texts.organizing}
        </p>
      </div>
    </main>
  );
}
