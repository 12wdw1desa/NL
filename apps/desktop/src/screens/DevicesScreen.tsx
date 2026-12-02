/**
 * Devices (UI design note, section 5, screen 7): every device of the
 * account with its type, name, online state or last seen time, version,
 * capabilities, and live sessions. Rename, remove (which takes effect at
 * once, T2), and add a device. Each enrollment is announced on the other
 * devices, with "Not you? Remove" (T2).
 *
 * The devices come from the session source, as the sidebar's do; the rest
 * is scripted for now (demo.ts). Renaming and removing change only what this
 * screen shows.
 */

import { useState } from "react";
import { Laptop, Plus, Server, ShieldAlert, Smartphone, Speaker } from "lucide-react";
import type { Device, SessionSummary } from "../conversation/source";
import { useI18n } from "../i18n/I18n";
import { Button } from "@nl/ui/Button";
import type { DeviceDetails } from "./demo";
import { DemoBadge } from "./parts";
import styles from "./Screen.module.css";

const ICONS: Record<Device["type"], React.ReactNode> = {
  computer: <Laptop aria-hidden />,
  phone: <Smartphone aria-hidden />,
  server: <Server aria-hidden />,
  speaker: <Speaker aria-hidden />,
};

interface Props {
  devices: readonly Device[];
  sessions: readonly SessionSummary[];
  details: Record<string, DeviceDetails>;
}

export function DevicesScreen({ devices, sessions, details }: Props) {
  const { t } = useI18n();
  const texts = t.screens.devices;
  const [names, setNames] = useState<Record<string, string>>({});
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const [renaming, setRenaming] = useState<string | null>(null);
  const [announced, setAnnounced] = useState(true);
  const remove = (id: string) => setRemoved((before) => new Set(before).add(id));
  const shown = devices.filter((device) => !removed.has(device.id));
  const phone = devices.find((device) => device.type === "phone");

  return (
    <main className={styles.screen} aria-label={t.sidebar.devicesScreen}>
      <div className={styles.column}>
        <div className={styles.top}>
          <p className={styles.intro}>{texts.intro}</p>
          <Button size="sm" icon={<Plus />}>
            {texts.add}
          </Button>
        </div>
        <DemoBadge />
        {announced && phone && !removed.has(phone.id) && (
          <div className={styles.notice} role="status">
            <ShieldAlert aria-hidden />
            <span>{texts.enrolled}</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                remove(phone.id);
                setAnnounced(false);
              }}
            >
              {texts.notYou}
            </Button>
          </div>
        )}
        <ul className={styles.card} aria-label={t.sidebar.devicesScreen}>
          {shown.map((device) => {
            const detail = details[device.id];
            const name = names[device.id] ?? device.name;
            const live = sessions.filter((session) => session.kind === "device" && session.deviceId === device.id).length;
            return (
              <li key={device.id} className={styles.row}>
                <span className={styles.rowIcon}>{ICONS[device.type]}</span>
                <div className={styles.rowMain}>
                  {renaming === device.id ? (
                    <input
                      className={styles.select}
                      aria-label={texts.rename}
                      defaultValue={name}
                      autoFocus
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          const value = event.currentTarget.value.trim();
                          if (value) setNames((before) => ({ ...before, [device.id]: value }));
                          setRenaming(null);
                        }
                        if (event.key === "Escape") setRenaming(null);
                      }}
                      onBlur={() => setRenaming(null)}
                    />
                  ) : (
                    <span className={styles.rowTitle}>
                      {name}
                      {device.self && <span className={styles.tag}>{t.sidebar.thisDevice}</span>}
                      <span className={styles.tag} data-tone={device.online ? "accent" : undefined}>
                        {device.online ? texts.online : t.sidebar.offline}
                      </span>
                    </span>
                  )}
                  <span className={styles.meta}>
                    {[
                      !device.online && detail?.lastSeen ? texts.lastSeen(detail.lastSeen) : null,
                      detail ? texts.version(detail.version) : null,
                      texts.sessions(live),
                      detail?.capabilities.join(" · "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                <div className={styles.actions}>
                  <Button size="sm" variant="ghost" onClick={() => setRenaming(device.id)}>
                    {texts.rename}
                  </Button>
                  {!device.self && (
                    <Button size="sm" variant="ghost" onClick={() => remove(device.id)}>
                      {texts.remove}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
