/**
 * The menu window (UI design note, section 6; src-tauri/src/menu.rs): the
 * pet's right-click menu and the tray icon's, drawn with the same Radix menu
 * and styles as the main window's menus, submenus included.
 *
 * The window covers the work area of the screen under the pointer and is
 * transparent; the native side tells it which menu to open and where. The
 * menu opens at that point, and Radix keeps it and its submenus on screen.
 * Choosing an item, Esc, or a click outside the menu closes it, and then the
 * window hides.
 *
 * *(user, 2026-12-01)* The two menus differ. The pet's is about the
 * character: talking to it, the session it follows, its avatar and size,
 * play, its settings, and closing it. The tray's is about the app: the main
 * window, a new session, showing the pet, click-through (which only the tray
 * can undo, since a pet that lets clicks through gets no right click), quiet,
 * Settings, and quitting. Say something opens the pet's input; the size and
 * Do not disturb take effect at once (pet.rs, app/quiet.ts).
 */

import { DropdownMenu } from "radix-ui";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AppWindow,
  BellOff,
  Check,
  ChevronRight,
  CornerDownRight,
  EyeOff,
  MessageCircle,
  MessagesSquare,
  MousePointerClick,
  PartyPopper,
  Power,
  Scaling,
  Settings,
  Smile,
  SquarePen,
} from "lucide-react";
import { localizedText } from "@nl/avatar-skill/format";
import { checkAvatar, type AvatarList } from "../avatars/avatars";
import type { SessionKind } from "../conversation/model";
import type { SessionSummary } from "../conversation/source";
import { useI18n } from "../i18n/I18n";
import type { MenuActions } from "../pet/channel";
import { currentQuiet, setQuiet, type QuietChoice } from "../app/quiet";
import type { PetPrefs, PetSize } from "../pet/look";
import { menuStyles } from "@nl/ui/Menu";
import styles from "./MenuWindow.module.css";

export type MenuKind = "pet" | "tray";

/** A menu to open, as the native side asks for it. */
export interface MenuRequest {
  kind: MenuKind;
  /** The pointer, in CSS pixels from the window's top-left corner. */
  x: number;
  y: number;
  clickThrough: boolean;
}


interface Props {
  request: MenuRequest | null;
  prefs: PetPrefs;
  avatars: AvatarList | null;
  /** This device's live sessions and the shared ones, which the pet can follow. */
  sessions: readonly SessionSummary[];
  /** The session the pet follows: the one open in the main window. */
  followed: string | null;
  actions: MenuActions;
  onClosed: () => void;
}

export function MenuWindow({ request, prefs, avatars, sessions, followed, actions, onClosed }: Props) {
  const [open, setOpen] = useState(false);
  const [quiet, setQuietState] = useState<QuietChoice>("off");
  useEffect(() => {
    setOpen(request !== null);
    if (request) setQuietState(currentQuiet(new Date()));
  }, [request]);
  const changeQuiet = (choice: QuietChoice) => {
    setQuiet(choice, new Date());
    setQuietState(choice);
  };
  if (!request) return null;

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) onClosed();
  };
  return (
    <DropdownMenu.Root open={open} onOpenChange={change} modal>
      {/* A point-sized anchor at the pointer: the menu opens there. */}
      <DropdownMenu.Trigger asChild>
        <span className={styles.anchor} style={{ left: request.x, top: request.y }} aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={menuStyles.menu} align="start" side="bottom" sideOffset={2} collisionPadding={8}>
          {request.kind === "pet" ? (
            <PetMenu prefs={prefs} avatars={avatars} sessions={sessions} followed={followed} actions={actions} />
          ) : (
            <TrayMenu prefs={prefs} clickThrough={request.clickThrough} quiet={quiet} onQuiet={changeQuiet} actions={actions} />
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Item({ icon, label, onSelect, disabled }: { icon: ReactNode; label: string; onSelect?: () => void; disabled?: boolean }) {
  return (
    <DropdownMenu.Item className={menuStyles.item} onSelect={onSelect} disabled={disabled}>
      {icon}
      <span>{label}</span>
    </DropdownMenu.Item>
  );
}

function Separator() {
  return <DropdownMenu.Separator className={menuStyles.separator} />;
}

function Sub({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger className={menuStyles.item}>
        {icon}
        <span>{label}</span>
        <ChevronRight className={styles.more} aria-hidden />
      </DropdownMenu.SubTrigger>
      <DropdownMenu.Portal>
        <DropdownMenu.SubContent className={menuStyles.menu} sideOffset={4} alignOffset={-4} collisionPadding={8}>
          {children}
        </DropdownMenu.SubContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Sub>
  );
}

/** One choice of several, with a check on the current one. */
function Radio<T extends string>({ value, current, label, onSelect }: { value: T; current: T; label: string; onSelect: (value: T) => void }) {
  return (
    <DropdownMenu.CheckboxItem className={menuStyles.item} checked={value === current} onCheckedChange={() => onSelect(value)}>
      <span className={styles.mark}>
        <DropdownMenu.ItemIndicator>
          <Check />
        </DropdownMenu.ItemIndicator>
      </span>
      <span>{label}</span>
    </DropdownMenu.CheckboxItem>
  );
}

function Toggle({ icon, label, checked, onChange }: { icon: ReactNode; label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <DropdownMenu.CheckboxItem className={menuStyles.item} checked={checked} onCheckedChange={onChange}>
      {icon}
      <span>{label}</span>
      <DropdownMenu.ItemIndicator className={menuStyles.check}>
        <Check />
      </DropdownMenu.ItemIndicator>
    </DropdownMenu.CheckboxItem>
  );
}

function PetMenu({
  prefs,
  avatars,
  sessions,
  followed,
  actions,
}: {
  prefs: PetPrefs;
  avatars: AvatarList | null;
  sessions: readonly SessionSummary[];
  followed: string | null;
  actions: MenuActions;
}) {
  const { t, locale } = useI18n();
  const texts = t.pet.menu;
  // The avatars the current mode can show, as Settings lists them (pet/look.ts).
  const listed = useMemo(
    () =>
      (avatars?.avatars.map(checkAvatar) ?? []).flatMap((avatar) => {
        const manifest = avatar.manifest;
        if (!manifest) return [];
        const fits = prefs.mode === "light" ? manifest.code || manifest.light : manifest.live2d;
        return fits ? [{ key: avatar.key, name: localizedText(manifest.name, locale) }] : [];
      }),
    [avatars, prefs.mode, locale],
  );
  const chosen = (prefs.mode === "light" ? prefs.light : prefs.live2d) ?? "";
  const choose = (key: string) => {
    const value = key === "" ? null : key;
    actions.setPetPrefs(prefs.mode === "light" ? { ...prefs, light: value } : { ...prefs, live2d: value });
  };
  return (
    <>
      <Item icon={<MessageCircle />} label={texts.say} onSelect={actions.openInput} />
      <Sub icon={<MessagesSquare />} label={texts.sessions}>
        {sessions.map((session) => (
          <Radio key={session.id} value={session.id} current={followed ?? ""} label={session.title} onSelect={actions.openSession} />
        ))}
        {sessions.length > 0 && <Separator />}
        <Item icon={<SquarePen />} label={texts.newSession} onSelect={() => actions.newSession("device")} />
        <Item icon={<AppWindow />} label={t.pet.openInWindow} onSelect={actions.openMain} />
      </Sub>
      <Sub icon={<Smile />} label={texts.avatar}>
        <Radio value={prefs.mode} current={prefs.mode} label={t.settings.pet.modes[prefs.mode]} onSelect={() => {}} />
        <Radio
          value={prefs.mode === "light" ? "live2d" : "light"}
          current={prefs.mode}
          label={t.settings.pet.modes[prefs.mode === "light" ? "live2d" : "light"]}
          onSelect={(mode) => actions.setPetPrefs({ ...prefs, mode })}
        />
        <Separator />
        {prefs.mode === "light" && <Radio value="" current={chosen} label={texts.ball} onSelect={choose} />}
        {listed.map((avatar) => (
          <Radio key={avatar.key} value={avatar.key} current={chosen} label={avatar.name} onSelect={choose} />
        ))}
        <Separator />
        <Item icon={<Settings />} label={texts.manageAvatars} onSelect={actions.openSettings} />
      </Sub>
      <Sub icon={<Scaling />} label={texts.size}>
        {(["small", "medium", "large"] as const).map((option) => (
          <Radio key={option} value={option} current={prefs.size} label={texts.sizes[option]} onSelect={(size: PetSize) => actions.setPetPrefs({ ...prefs, size })} />
        ))}
      </Sub>
      <Item icon={<PartyPopper />} label={texts.play} onSelect={actions.play} />
      <Separator />
      <Item icon={<Settings />} label={texts.settings} onSelect={actions.openSettings} />
      <Item icon={<EyeOff />} label={texts.hide} onSelect={() => actions.setPetShown(false)} />
    </>
  );
}

function TrayMenu({
  prefs,
  clickThrough,
  quiet,
  onQuiet,
  actions,
}: {
  prefs: PetPrefs;
  clickThrough: boolean;
  quiet: QuietChoice;
  onQuiet: (quiet: QuietChoice) => void;
  actions: MenuActions;
}) {
  const { t } = useI18n();
  const texts = t.tray;
  const start = (kind: SessionKind) => () => actions.newSession(kind);
  return (
    <>
      <Item icon={<AppWindow />} label={texts.open} onSelect={actions.openMain} />
      <Sub icon={<SquarePen />} label={texts.newSession}>
        <Item icon={<MessagesSquare />} label={t.titlebar.newShared} onSelect={start("shared")} />
        <Item icon={<AppWindow />} label={t.titlebar.newDevice(t.sidebar.thisDevice)} onSelect={start("device")} />
      </Sub>
      <Sub icon={<Smile />} label={texts.pet}>
        <Toggle icon={<Smile />} label={texts.showPet} checked={prefs.shown} onChange={actions.setPetShown} />
        <Toggle icon={<MousePointerClick />} label={texts.clickThrough} checked={clickThrough} onChange={actions.setClickThrough} />
        <Item icon={<CornerDownRight />} label={texts.toCorner} onSelect={actions.petToCorner} />
      </Sub>
      <Sub icon={<BellOff />} label={texts.quiet}>
        <Radio value="off" current={quiet} label={texts.quietOff} onSelect={onQuiet} />
        <Radio value="hour" current={quiet} label={texts.quietHour} onSelect={onQuiet} />
        <Radio value="morning" current={quiet} label={texts.quietMorning} onSelect={onQuiet} />
      </Sub>
      <Separator />
      <Item icon={<Settings />} label={texts.settings} onSelect={actions.openSettings} />
      <Item icon={<Power />} label={texts.quit} onSelect={actions.quit} />
    </>
  );
}
