/**
 * The devices screen (UI design note, section 5): every device enrolled in
 * the account with its type, name, online state or last-seen time, version,
 * capabilities, and live sessions. Supports renaming, immediate removal
 * (T2), adding a device, and a new-enrollment announcement banner with
 * "Not you? Remove" (T2).
 */

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Laptop, Pencil, Plus, Server, ShieldAlert, Smartphone, Speaker, Trash2 } from "lucide-react";
import type { Device, SessionSource } from "../conversation/source";
import { useI18n } from "../i18n/I18n";
import { Button } from "../ui/Button";
import type { DevicesSource } from "./source";
import styles from "./DevicesScreen.module.css";

interface Props {
  source: DevicesSource;
  sessions: SessionSource;
  onOpenSession: (id: string) => void;
}

const ICONS: Record<Device["type"], ReactNode> = {
  computer: <Laptop aria-hidden />,
  phone: <Smartphone aria-hidden />,
  server: <Server aria-hidden />,
  speaker: <Speaker aria-hidden />,
};

export function DevicesScreen({ source, sessions, onOpenSession }: Props) {
  const { t } = useI18n();
  const devices = useSyncExternalStore(source.subscribe, source.devices);
  const liveSessions = useSyncExternalStore(sessions.subscribe, sessions.list);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<Device["type"]>("phone");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const recent = devices.filter((device) => device.recentEnrollment);

  const submitAdd = () => {
    if (!newName.trim()) return;
    source.add(newName, newType);
    setNewName("");
    setAdding(false);
  };

  const submitRename = () => {
    if (!renamingId || !renameDraft.trim()) return;
    source.rename(renamingId, renameDraft);
    setRenamingId(null);
    setRenameDraft("");
  };

  return (
    <main className={styles.screen} aria-label={t.devices.title}>
      <div className={styles.column}>
        <div className={styles.topRow}>
          <p className={styles.intro}>{t.devices.intro}</p>
          <Button size="sm" icon={<Plus aria-hidden />} onClick={() => setAdding((v) => !v)}>
            {t.devices.addDevice}
          </Button>
        </div>

        {recent.map((device) => (
          <div key={`enroll-${device.id}`} className={styles.banner} role="alert">
            <span className={styles.bannerText}>
              <ShieldAlert aria-hidden />
              <span>{t.devices.enrolledNotice(device.name)}</span>
            </span>
            <div className={styles.bannerActions}>
              <Button size="sm" variant="danger" onClick={() => source.remove(device.id)}>
                {t.devices.notYouRemove}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => source.acknowledge(device.id)}>
                {t.devices.dismiss}
              </Button>
            </div>
          </div>
        ))}

        {adding && (
          <div className={styles.addForm} role="form" aria-label={t.devices.addDevice}>
            <div className={styles.addFields}>
              <input
                type="text"
                className={styles.input}
                placeholder={t.devices.namePlaceholder}
                aria-label={t.devices.namePlaceholder}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
              />
              <select
                className={styles.select}
                aria-label={t.devices.typeLabel}
                value={newType}
                onChange={(event) => setNewType(event.target.value as Device["type"])}
              >
                <option value="computer">{t.devices.types.computer}</option>
                <option value="phone">{t.devices.types.phone}</option>
                <option value="speaker">{t.devices.types.speaker}</option>
                <option value="server">{t.devices.types.server}</option>
              </select>
            </div>
            <div className={styles.bannerActions}>
              <Button size="sm" variant="primary" onClick={submitAdd} disabled={!newName.trim()}>
                {t.devices.addConfirm}
              </Button>
              <Button size="sm" onClick={() => setAdding(false)}>
                {t.devices.cancel}
              </Button>
            </div>
          </div>
        )}

        <ul className={styles.list}>
          {devices.map((device) => {
            const deviceSessions = liveSessions.filter((s) => s.kind === "device" && s.deviceId === device.id);
            const isRenaming = renamingId === device.id;
            return (
              <li key={device.id} className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.titleRow}>
                    {ICONS[device.type]}
                    <span className={styles.name}>{device.name}</span>
                    <span className={styles.tag}>{t.devices.types[device.type]}</span>
                    {device.self && <span className={styles.tag}>{t.sidebar.thisDevice}</span>}
                    <span className={styles.tag}>{device.online ? t.devices.online : t.devices.lastSeen(device.lastSeen)}</span>
                  </div>
                  {!isRenaming && (
                    <div className={styles.actions}>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Pencil aria-hidden />}
                        onClick={() => {
                          setRenamingId(device.id);
                          setRenameDraft(device.name);
                        }}
                      >
                        {t.devices.rename}
                      </Button>
                      {!device.self && (
                        <Button size="sm" variant="ghost" icon={<Trash2 aria-hidden />} onClick={() => source.remove(device.id)}>
                          {t.devices.remove}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {isRenaming && (
                  <div className={styles.renameRow}>
                    <input
                      type="text"
                      className={styles.input}
                      aria-label={t.devices.renameLabel(device.name)}
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                    />
                    <Button size="sm" variant="primary" onClick={submitRename} disabled={!renameDraft.trim()}>
                      {t.devices.save}
                    </Button>
                    <Button size="sm" onClick={() => setRenamingId(null)}>
                      {t.devices.cancel}
                    </Button>
                  </div>
                )}

                <div className={styles.meta}>{t.devices.version(device.version)}</div>

                <div className={styles.caps}>
                  {device.capabilities.map((cap) => (
                    <span key={cap} className={styles.tag}>
                      {cap}
                    </span>
                  ))}
                </div>

                <div className={styles.sessions}>
                  <span>{t.devices.liveSessions(deviceSessions.length)}</span>
                  {deviceSessions.map((session) => (
                    <button key={session.id} type="button" className={styles.sessionLink} onClick={() => onOpenSession(session.id)}>
                      {session.title}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
