/**
 * Menu window entry: renders the pet's and the tray's menus into #menu
 * (menu.html), in the user's theme, light or dark, and language, kept on
 * this device and shared with the other windows. See MenuWindow.tsx.
 */

import "@nl/tokens/tokens.css";
import "../app/global.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { applyAppearance, loadAppearance, resolveMode } from "../app/appearance";
import { guardContextMenu } from "../app/webview";
import { loadAvatars, type AvatarList } from "../avatars/avatars";
import { I18nProvider, storedLocale, useI18n } from "../i18n/I18n";
import { loadPetPrefs } from "../pet/look";
import { menuActions, subscribeMenu, type MenuState } from "../pet/channel";
import { MenuWindow, type MenuRequest } from "./MenuWindow";

guardContextMenu();

/** Settings live in each window's storage, which they share; read them again whenever a menu opens. */
function Menus() {
  const { setLocale } = useI18n();
  const [request, setRequest] = useState<MenuRequest | null>(null);
  const [state, setState] = useState<MenuState>({ sessions: [], followed: null });
  const [prefs, setPrefs] = useState(loadPetPrefs);
  const [avatars, setAvatars] = useState<AvatarList | null>(null);
  useEffect(
    () =>
      subscribeMenu<MenuRequest>(setState, (next) => {
        const appearance = loadAppearance();
        applyAppearance(document.documentElement, appearance.theme, resolveMode(appearance.mode, matchMedia("(prefers-color-scheme: dark)").matches));
        const locale = storedLocale();
        if (locale) setLocale(locale);
        setPrefs(loadPetPrefs());
        loadAvatars().then(setAvatars, () => setAvatars(null));
        setRequest(next);
      }),
    [],
  );
  // The native side hides the window when it loses the focus; the menu closes with it, so it never comes back stale.
  useEffect(() => {
    const close = () => setRequest(null);
    window.addEventListener("blur", close);
    return () => window.removeEventListener("blur", close);
  }, []);
  return (
    <MenuWindow
      request={request}
      prefs={prefs}
      avatars={avatars}
      sessions={state.sessions}
      followed={state.followed}
      actions={menuActions}
      onClosed={() => {
        setRequest(null);
        menuActions.close();
      }}
    />
  );
}

const root = document.getElementById("menu");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <I18nProvider>
        <Menus />
      </I18nProvider>
    </StrictMode>,
  );
}
