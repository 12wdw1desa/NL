/**
 * The memory screen (UI design note, section 5): the memory files headed by
 * the index file, each showing its text, when and on which device it was
 * written, and its provenance (T10). Users can search, filter (recent,
 * urgent, or by provenance), edit, delete, and export everything (product
 * rule 4, S9). Conversation summaries appear below as a read-only folder
 * (S3, S5), and a quiet status indicator appears while memory is organizing
 * (S4).
 */

import { useState, useSyncExternalStore } from "react";
import { Download, FolderLock, Pencil, Search, Trash2 } from "lucide-react";
import type { SessionSource } from "../conversation/source";
import { useI18n } from "../i18n/I18n";
import { Button } from "../ui/Button";
import type { MemoryEntry, MemoryProvenance, MemorySource } from "./source";
import styles from "./MemoryScreen.module.css";

type Filter = "all" | "recent" | "urgent" | MemoryProvenance;

interface Props {
  source: MemorySource;
  sessions: SessionSource;
  onOpenSession: (id: string) => void;
  onOpenArchive: () => void;
  /** Optional export handler for tests or native save dialogs; defaults to a browser download. */
  onExport?: (json: string) => void;
}

function downloadJson(json: string) {
  if (typeof URL.createObjectURL !== "function") return;
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "nl-memory-export.json";
  link.click();
  URL.revokeObjectURL(url);
}

function matchesFilter(entry: MemoryEntry, filter: Filter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "recent":
      return entry.recent;
    case "urgent":
      return entry.urgent;
    default:
      return entry.provenance === filter;
  }
}

export function MemoryScreen({ source, sessions, onOpenSession, onOpenArchive, onExport }: Props) {
  const { t } = useI18n();
  const entries = useSyncExternalStore(source.subscribe, source.entries);
  const organizing = useSyncExternalStore(source.subscribe, source.organizing);
  const archive = useSyncExternalStore(sessions.subscribe, sessions.archive);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [exported, setExported] = useState(false);

  const needle = query.trim().toLowerCase();
  const filtered = entries
    .filter((entry) => matchesFilter(entry, filter))
    .filter(
      (entry) =>
        !needle ||
        entry.title.toLowerCase().includes(needle) ||
        entry.text.toLowerCase().includes(needle) ||
        entry.file.toLowerCase().includes(needle) ||
        entry.device.toLowerCase().includes(needle),
    )
    // Keep the index file at the top of the list whenever it is visible.
    .sort((a, b) => Number(Boolean(b.isIndex)) - Number(Boolean(a.isIndex)));

  const filters: Array<{ id: Filter; label: string }> = [
    { id: "all", label: t.memory.filters.all },
    { id: "recent", label: t.memory.filters.recent },
    { id: "urgent", label: t.memory.filters.urgent },
    { id: "user", label: t.memory.sources.user },
    { id: "inferred", label: t.memory.sources.inferred },
    { id: "tool", label: t.memory.sources.tool },
  ];

  const startEdit = (entry: MemoryEntry) => {
    setEditingId(entry.id);
    setDraft(entry.text);
  };

  const saveEdit = () => {
    if (editingId === null) return;
    source.edit(editingId, draft);
    setEditingId(null);
    setDraft("");
  };

  const handleExport = () => {
    const json = source.exportAll();
    if (onExport) {
      onExport(json);
    } else {
      downloadJson(json);
    }
    setExported(true);
  };

  return (
    <main className={styles.screen} aria-label={t.memory.title}>
      <div className={styles.column}>
        <div className={styles.topRow}>
          <p className={styles.intro}>{t.memory.intro}</p>
          <div className={styles.topActions}>
            {exported && (
              <span className={styles.exported} role="status">
                {t.memory.exported}
              </span>
            )}
            <Button size="sm" icon={<Download aria-hidden />} onClick={handleExport}>
              {t.memory.exportAll}
            </Button>
          </div>
        </div>

        {organizing && (
          <div className={styles.organizing} role="status">
            <span className={styles.organizingDot} aria-hidden />
            <span>{t.memory.organizing}</span>
          </div>
        )}

        <label className={styles.search}>
          <Search aria-hidden />
          <input
            type="search"
            placeholder={t.memory.search}
            aria-label={t.memory.search}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className={styles.filters} role="group" aria-label={t.memory.filterLabel}>
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.filter}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className={styles.empty}>{entries.length === 0 ? t.memory.empty : t.memory.noMatch}</p>
        ) : (
          <ul className={styles.items}>
            {filtered.map((entry) => {
              const isEditing = editingId === entry.id;
              return (
                <li key={entry.id} className={styles.item}>
                  <div className={styles.itemHead}>
                    <div className={styles.titleRow}>
                      <span className={styles.title}>{entry.title}</span>
                      <span className={styles.file}>{entry.file}</span>
                      {entry.isIndex && <span className={styles.tag}>{t.memory.indexBadge}</span>}
                      {entry.urgent && <span className={`${styles.tag} ${styles.tagUrgent}`}>{t.memory.urgentBadge}</span>}
                    </div>
                    {!isEditing && (
                      <div className={styles.itemActions}>
                        <Button size="sm" variant="ghost" icon={<Pencil aria-hidden />} onClick={() => startEdit(entry)}>
                          {t.memory.edit}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 aria-hidden />}
                          onClick={() => source.remove(entry.id)}
                        >
                          {t.memory.delete}
                        </Button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className={styles.editor}>
                      <textarea
                        className={styles.textarea}
                        aria-label={t.memory.editLabel(entry.title)}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                      />
                      <div className={styles.editorActions}>
                        <Button size="sm" variant="primary" onClick={saveEdit} disabled={!draft.trim()}>
                          {t.memory.save}
                        </Button>
                        <Button size="sm" onClick={() => setEditingId(null)}>
                          {t.memory.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className={styles.text}>{entry.text}</p>
                  )}

                  <div className={styles.meta}>
                    <span>{t.memory.sources[entry.provenance]}</span>
                    <span>·</span>
                    <span>{entry.device}</span>
                    <span>·</span>
                    <span>{entry.when}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <section className={styles.summaries} aria-label={t.memory.summariesTitle}>
          <div className={styles.summariesHead}>
            <h2 className={styles.summariesTitle}>
              <FolderLock aria-hidden />
              <span>{t.memory.summariesTitle}</span>
              <span className={styles.tag}>{t.memory.readOnly}</span>
            </h2>
            <Button size="sm" variant="ghost" onClick={onOpenArchive}>
              {t.memory.openArchive}
            </Button>
          </div>
          {archive.length === 0 ? (
            <p className={styles.empty}>{t.memory.summariesEmpty}</p>
          ) : (
            <ul className={styles.summariesList}>
              {archive.map((item) => (
                <li key={item.id}>
                  <button type="button" className={styles.summaryButton} onClick={() => onOpenSession(item.id)}>
                    <span>{item.title}</span>
                    <span className={styles.summaryWhen}>{item.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
