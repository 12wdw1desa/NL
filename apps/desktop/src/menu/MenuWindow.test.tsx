import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AvatarList } from "../avatars/avatars";
import type { SessionSummary } from "../conversation/source";
import { I18nProvider } from "../i18n/I18n";
import { en } from "../i18n/messages";
import type { MenuActions } from "../pet/channel";
import { DEFAULT_PET, type PetPrefs } from "../pet/look";
import { MenuWindow, type MenuKind } from "./MenuWindow";

const actions = (): MenuActions => ({
  openMain: vi.fn(),
  newSession: vi.fn(),
  openSession: vi.fn(),
  openSettings: vi.fn(),
  setPetPrefs: vi.fn(),
  setPetShown: vi.fn(),
  play: vi.fn(),
  openInput: vi.fn(),
  setClickThrough: vi.fn(),
  petToCorner: vi.fn(),
  quit: vi.fn(),
  close: vi.fn(),
});

const session = (id: string, title: string): SessionSummary => ({ id, title, kind: "shared", status: { kind: "idle", archivesInMinutes: 30 }, acceptsTasks: true });

const avatars: AvatarList = {
  folder: "C:/avatars",
  live2d: "ready",
  runtimeFolder: "C:/runtime",
  avatars: [
    {
      key: "cat",
      development: false,
      problem: null,
      manifest: JSON.stringify({
        nlAvatar: 1,
        id: "cat",
        name: "Cat",
        author: "a",
        license: "b",
        light: { size: [64, 64], animations: { idle: { image: "a.png" } }, states: { idle: "idle" } },
      }),
      files: ["avatar.json", "a.png"],
      skipped: [],
    },
  ],
};

function open(kind: MenuKind, options: { prefs?: PetPrefs; clickThrough?: boolean } = {}) {
  const calls = actions();
  const onClosed = vi.fn();
  render(
    <I18nProvider initial="en">
      <MenuWindow
        request={{ kind, x: 100, y: 100, clickThrough: options.clickThrough ?? false }}
        prefs={options.prefs ?? DEFAULT_PET}
        avatars={avatars}
        sessions={[session("a", "Errands"), session("b", "Trip")]}
        followed="a"
        actions={calls}
        onClosed={onClosed}
      />
    </I18nProvider>,
  );
  return { calls, onClosed, menu: screen.getByRole("menu") };
}

const names = (menu: HTMLElement) => [...menu.querySelectorAll('[role^="menuitem"]')].map((item) => item.textContent);

describe("the pet's menu", () => {
  it("is about the character, with submenus for its sessions, avatar, and size", () => {
    const { menu } = open("pet");
    const texts = en.pet.menu;
    expect(names(menu)).toEqual([texts.say, texts.sessions, texts.avatar, texts.size, texts.play, texts.settings, texts.hide]);
    expect(within(menu).queryByText(en.tray.quit)).toBeNull();
  });

  it("plays, and closes the pet, then closes itself", async () => {
    const user = userEvent.setup();
    const { calls, menu, onClosed } = open("pet");
    await user.click(within(menu).getByRole("menuitem", { name: en.pet.menu.play }));
    expect(calls.play).toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalled();
  });

  it("opens the pet's input from Say something", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("pet");
    await user.click(within(menu).getByRole("menuitem", { name: en.pet.menu.say }));
    expect(calls.openInput).toHaveBeenCalled();
  });

  it("resizes the pet through its settings", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("pet");
    await user.click(within(menu).getByRole("menuitem", { name: en.pet.menu.size }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: en.pet.menu.sizes.large }));
    expect(calls.setPetPrefs).toHaveBeenCalledWith({ ...DEFAULT_PET, size: "large" });
  });

  it("lists the sessions the pet can follow, checking the followed one, and opens another", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("pet");
    await user.click(within(menu).getByRole("menuitem", { name: en.pet.menu.sessions }));
    const sessions = await screen.findAllByRole("menuitemcheckbox");
    expect(sessions.map((item) => [item.textContent, item.getAttribute("aria-checked")])).toEqual([
      ["Errands", "true"],
      ["Trip", "false"],
    ]);
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Trip" }));
    expect(calls.openSession).toHaveBeenCalledWith("b");
  });

  it("switches the avatar among those of the current mode, the ball included in light mode", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("pet");
    await user.click(within(menu).getByRole("menuitem", { name: en.pet.menu.avatar }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Cat" }));
    expect(calls.setPetPrefs).toHaveBeenCalledWith({ ...DEFAULT_PET, light: "cat" });
  });
});

describe("the tray's menu", () => {
  it("is about the app: the main window, a new session, the pet, quiet, Settings, and quitting", () => {
    const { menu } = open("tray");
    const texts = en.tray;
    expect(names(menu)).toEqual([texts.open, texts.newSession, texts.pet, texts.quiet, texts.settings, texts.quit]);
  });

  it("turns click-through off, which a pet that lets clicks through cannot do from its own menu", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("tray", { clickThrough: true });
    await user.click(within(menu).getByRole("menuitem", { name: en.tray.pet }));
    const toggle = await screen.findByRole("menuitemcheckbox", { name: en.tray.clickThrough });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle);
    expect(calls.setClickThrough).toHaveBeenCalledWith(false);
  });

  it("quits NL", async () => {
    const user = userEvent.setup();
    const { calls, menu } = open("tray");
    await user.click(within(menu).getByRole("menuitem", { name: en.tray.quit }));
    expect(calls.quit).toHaveBeenCalled();
  });
});
