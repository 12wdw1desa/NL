//! NL's own menus: the pet's right-click menu and the tray icon's (UI design
//! note, section 6).
//!
//! *(user, 2026-12-01)* The menus must look like the main window's, and the
//! system's native menus cannot be styled. The pet's window is too small to
//! hold a menu with submenus, so both menus are drawn in a window of their
//! own, `menu` in tauri.conf.json (frontend: menu.html, src/menu): a
//! transparent, frameless, always-on-top window, created hidden at start and
//! reused.
//!
//! To open a menu, the window is laid over the work area of the screen under
//! the pointer and told which menu to show and where the pointer is; the page
//! draws the menu there with the main window's menu component, which keeps
//! it and its submenus on screen. A click anywhere outside the menu, Esc, a
//! choice, or the window losing the focus closes it, and the window hides.
//!
//! The tray icon: a left click brings the main window to the front, and a
//! right click opens the tray's menu. The pet's menu is about the character;
//! the tray's is about the app (showing the pet, click-through, quiet, quit),
//! and stays reachable when the pet lets clicks through or is hidden.

use std::sync::atomic::{AtomicBool, Ordering};

use serde::{Deserialize, Serialize};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Runtime, Window, WindowEvent,
};

use crate::pet;

/// The menu window's label in tauri.conf.json.
pub const MENU: &str = "menu";

/// Sent to the menu window to open a menu; the payload is an `OpenRequest`.
const OPEN_EVENT: &str = "nl-menu-open";

/// Which menu to show.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum MenuKind {
    Pet,
    Tray,
}

/// What the menu window needs to draw a menu.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct OpenRequest {
    kind: MenuKind,
    /// Where the pointer is, in CSS pixels from the window's top-left corner.
    x: f64,
    y: f64,
    /// Whether the pet lets clicks through, which only the tray's menu can undo.
    click_through: bool,
}

/// Whether the pet lets clicks through to what is under it. Not kept across
/// runs, so that a restart always gives back a pet that can be clicked.
#[derive(Default)]
pub struct ClickThrough(AtomicBool);

/// The pointer's place in the menu window, in CSS pixels, when the window
/// covers the work area at `area_position` of `area_size` (physical pixels)
/// on a screen of `scale`. A pointer outside the work area, as on the tray in
/// the taskbar, is moved to its nearest edge, so the menu opens beside it.
pub fn anchor(
    cursor: (f64, f64),
    area_position: (i32, i32),
    area_size: (u32, u32),
    scale: f64,
) -> (f64, f64) {
    let x = (cursor.0 - f64::from(area_position.0)).clamp(0.0, f64::from(area_size.0));
    let y = (cursor.1 - f64::from(area_position.1)).clamp(0.0, f64::from(area_size.1));
    (x / scale, y / scale)
}

/// Opens menu `kind` where the pointer is.
pub fn open<R: Runtime>(app: &AppHandle<R>, kind: MenuKind) -> tauri::Result<()> {
    let Some(window) = app.get_webview_window(MENU) else {
        return Ok(());
    };
    let cursor = app.cursor_position()?;
    let Some(monitor) = app
        .monitor_from_point(cursor.x, cursor.y)?
        .or(app.primary_monitor()?)
    else {
        return Ok(());
    };
    let area = monitor.work_area();
    window.set_position(PhysicalPosition::new(area.position.x, area.position.y))?;
    window.set_size(PhysicalSize::new(area.size.width, area.size.height))?;
    let (x, y) = anchor(
        (cursor.x, cursor.y),
        (area.position.x, area.position.y),
        (area.size.width, area.size.height),
        monitor.scale_factor(),
    );
    let click_through = app.state::<ClickThrough>().0.load(Ordering::Relaxed);
    app.emit_to(
        MENU,
        OPEN_EVENT,
        OpenRequest {
            kind,
            x,
            y,
            click_through,
        },
    )?;
    window.show()?;
    window.set_focus()
}

fn hide<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window(MENU) {
        let _ = window.hide();
    }
}

/// Opens a menu where the pointer is, as a right click on the pet asks.
#[tauri::command]
pub fn open_menu<R: Runtime>(app: AppHandle<R>, kind: MenuKind) -> Result<(), String> {
    open(&app, kind).map_err(|error| error.to_string())
}

/// Hides the menu window once its menu has closed.
#[tauri::command]
pub fn close_menu<R: Runtime>(app: AppHandle<R>) {
    hide(&app);
}

/// Quits NL, as the tray's menu asks.
#[tauri::command]
pub fn quit<R: Runtime>(app: AppHandle<R>) {
    app.exit(0);
}

/// Lets clicks through the pet, or stops; the tray's menu turns it on and off.
#[tauri::command]
pub fn set_click_through<R: Runtime>(app: AppHandle<R>, on: bool) -> Result<(), String> {
    if let Some(pet) = app.get_webview_window(pet::PET) {
        pet.set_ignore_cursor_events(on)
            .map_err(|error| error.to_string())?;
    }
    app.state::<ClickThrough>().0.store(on, Ordering::Relaxed);
    Ok(())
}

/// Whether the pet lets clicks through now, for Settings.
#[tauri::command]
pub fn click_through<R: Runtime>(app: AppHandle<R>) -> bool {
    app.state::<ClickThrough>().0.load(Ordering::Relaxed)
}

/// Puts the pet back in the bottom-right corner of its screen.
#[tauri::command]
pub fn pet_to_corner<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    match app.get_webview_window(pet::PET) {
        Some(window) => pet::place_in_corner(&window).map_err(|error| error.to_string()),
        None => Ok(()),
    }
}

/// Adds NL's icon to the tray (the notification area on Windows).
pub fn install_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let mut tray = TrayIconBuilder::with_id("nl")
        .tooltip("NL")
        .on_tray_icon_event(|tray, event| {
            let TrayIconEvent::Click {
                button,
                button_state: MouseButtonState::Up,
                ..
            } = event
            else {
                return;
            };
            let app = tray.app_handle();
            match button {
                MouseButton::Left => pet::show_main(app),
                MouseButton::Right => {
                    let _ = open(app, MenuKind::Tray);
                }
                MouseButton::Middle => {}
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// The menu window hides when it loses the focus, and closing it only hides it.
pub fn on_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    if window.label() != MENU {
        return;
    }
    match event {
        WindowEvent::Focused(false) => {
            let _ = window.hide();
        }
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            let _ = window.hide();
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_anchor_is_the_pointer_in_css_pixels_from_the_work_area() {
        assert_eq!(
            anchor((300.0, 150.0), (0, 0), (1920, 1040), 1.5),
            (200.0, 100.0)
        );
        // A screen left of the primary one has negative coordinates.
        assert_eq!(
            anchor((-1000.0, 200.0), (-1920, 0), (1920, 1080), 1.0),
            (920.0, 200.0)
        );
    }

    #[test]
    fn a_pointer_on_the_taskbar_anchors_at_the_work_areas_edge() {
        // The tray sits in the taskbar, below a work area 1040 pixels high.
        assert_eq!(
            anchor((1800.0, 1060.0), (0, 0), (1920, 1040), 1.0),
            (1800.0, 1040.0)
        );
    }

    #[test]
    fn the_menu_kinds_are_named_as_the_page_expects() {
        assert_eq!(serde_json::to_string(&MenuKind::Tray).unwrap(), r#""tray""#);
        let kind: MenuKind = serde_json::from_str(r#""pet""#).unwrap();
        assert_eq!(kind, MenuKind::Pet);
    }
}
