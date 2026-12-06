/**
 * Devices (UI design note, section 8): the account's devices with their
 * presence (T2), renaming and removal, and enrollment announcements. An
 * announcement tells the user that a device joined, so that one they did
 * not add is noticed and removed.
 */

import { useState } from "react";
import { Cpu, Monitor, Server, ShieldAlert, Smartphone } from "lucide-react";
import { Button } from "@nl/ui/Button";
import type { Device, DeviceKind, UserGateway } from "../shared/gateway";
import { formatAgo, formatDate } from "../shared/format";
import { useLoad } from "../shared/hooks";
import { useI18n } from "../shared/i18n";
import { Dialog, Field, Loading, ScreenTop } from "../shared/parts";
import page from "../shared/Page.module.css";

const KIND_ICONS: Record<DeviceKind, typeof Monitor> = { desktop: Monitor, phone: Smartphone, server: Server, device: Cpu };

export function DevicesScreen({ gateway }: { gateway: UserGateway }) {
  const { t, locale } = useI18n();
  const texts = t.user.devices;
  const { data, reload } = useLoad(() => Promise.all([gateway.devices(), gateway.announcements()]));
  const [renaming, setRenaming] = useState<Device | null>(null);
  const [newName, setNewName] = useState("");
  const [removing, setRemoving] = useState<Device | null>(null);

  if (!data) return <Loading />;
  const [devices, announcements] = data;
  return (
    <main className={page.column}>
      <ScreenTop title={t.user.nav.devices} intro={texts.intro} />

      {announcements.map((item) => (
        <div key={item.id} className={page.banner} role="status">
          <ShieldAlert aria-hidden />
          <p>
            {texts.joined(item.deviceName, formatAgo(item.at, locale))}
          </p>
          <div className={page.buttons}>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                const device = devices.find((candidate) => candidate.id === item.device);
                if (device) setRemoving(device);
              }}
            >
              {t.common.remove}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await gateway.dismissAnnouncement(item.id);
                reload();
              }}
            >
              {texts.dismiss}
            </Button>
          </div>
        </div>
      ))}

      <ul className={page.card} aria-label={t.user.nav.devices}>
        {devices.map((device) => {
          const Icon = KIND_ICONS[device.kind];
          return (
            <li key={device.id} className={page.row}>
              <span className={page.rowIcon}>
                <Icon aria-hidden />
              </span>
              <div className={page.rowMain}>
                <span className={page.rowTitle}>
                  {device.name}
                  <span className={page.tag}>{t.common.kinds[device.kind]}</span>
                </span>
                <span className={page.rowMeta}>
                  <span className={device.online ? page.dotOn : page.dot} aria-hidden />{" "}
                  {device.online ? texts.online : texts.lastSeen(formatAgo(device.lastSeen, locale))} · {device.platform} ·{" "}
                  {texts.enrolled(formatDate(device.enrolled, locale))}
                </span>
              </div>
              <div className={page.rowActions}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setNewName(device.name);
                    setRenaming(device);
                  }}
                >
                  {t.common.rename}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRemoving(device)}>
                  {t.common.remove}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={page.hint}>{texts.addHint}</p>

      {renaming && (
        <Dialog
          title={t.common.rename}
          submit={t.common.save}
          disabled={newName.trim() === ""}
          onSubmit={async () => {
            await gateway.renameDevice(renaming.id, newName.trim());
            reload();
          }}
          onClose={() => setRenaming(null)}
        >
          <Field label={texts.renameLabel} value={newName} autoFocus onChange={(event) => setNewName(event.target.value)} />
        </Dialog>
      )}
      {removing && (
        <Dialog
          title={texts.removeConfirm(removing.name)}
          description={texts.removeHint}
          submit={t.common.remove}
          danger
          onSubmit={async () => {
            await gateway.removeDevice(removing.id);
            reload();
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </main>
  );
}
