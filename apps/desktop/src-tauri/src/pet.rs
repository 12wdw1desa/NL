//! How the pet and main windows show, hide, and close (UI design note,
//! section 6). The pet's right-click menu and the tray's are in menu.rs.
//!
//! The app lives as long as one of its windows can be seen:
//!
//! - closing the main window hides it while the pet is shown, so that the
//!   pet's menu and the tray can open it again, and quits NL otherwise;
//! - closing the pet only hides it, like its menu's "hide" does, and the
//!   main window comes back if it was hidden, so that NL never runs with no
//!   window at all;
//! - whether the pet is shown is a setting kept by the main window, which
//!   shows or hides the pet when it starts and whenever the setting changes
//!   (`set_pet_shown`). Every change is announced to both windows
//!   (`SHOWN_EVENT`), so that Settings follows a pet hidden from its menu.

use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, Runtime, WebviewWindow, Window, WindowEvent,
};

use crate::placement;

/// The windows' labels in tauri.conf.json.
pub const MAIN: &str = "main";
pub const PET: &str = "pet";

/// Sent to every window when the pet is shown or hidden; the payload is `true` or `false`.
pub const SHOWN_EVENT: &str = "nl-pet-shown";
/// Gap kept between the pet and the screen edges, in physical pixels. Large
/// enough to clear a typical bottom taskbar or dock.
const SCREEN_MARGIN: i32 = 64;

/// What closing the main window does.
#[derive(Debug, PartialEq, Eq)]
pub enum MainClose {
    /// Hide it: the pet stays, and its menu opens the window again.
    Hide,
    /// Quit NL: nothing would be left on screen.
    Quit,
}

/// Closing the main window hides it while the pet is shown, and quits NL otherwise.
pub fn main_close(pet_shown: bool) -> MainClose {
    if pet_shown {
        MainClose::Hide
    } else {
        MainClose::Quit
    }
}

/// Whether hiding the pet must bring the main window back: it must when the
/// main window is hidden too, or NL would run with no window at all.
pub fn shows_main_after_hiding_pet(main_visible: bool) -> bool {
    !main_visible
}

/// Puts the pet in the bottom-right corner of its screen.
///
/// Its size comes from tauri.conf.json because a hidden window cannot report
/// it reliably on every platform (see placement.rs).
pub fn place_in_corner<R: Runtime>(pet: &WebviewWindow<R>) -> tauri::Result<()> {
    let configured = pet
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == PET)
        .map(|window| (window.width, window.height));
    if let (Some(monitor), Some(logical_size)) = (pet.current_monitor()?, configured) {
        let (x, y) = placement::bottom_right(
            (monitor.position().x, monitor.position().y),
            (monitor.size().width, monitor.size().height),
            placement::physical_size(logical_size, monitor.scale_factor()),
            SCREEN_MARGIN,
        );
        pet.set_position(PhysicalPosition::new(x, y))?;
    }
    Ok(())
}

/// Shows or hides the pet, as Settings asks.
#[tauri::command]
pub fn set_pet_shown<R: Runtime>(app: AppHandle<R>, shown: bool) {
    set_shown(&app, shown);
}

/// Brings the main window to the front, as a click on the pet's bubble asks.
#[tauri::command]
pub fn open_main<R: Runtime>(app: AppHandle<R>) {
    show_main(&app);
}

/// Turns closing either window into what the module comment describes.
pub fn on_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else {
        return;
    };
    let app = window.app_handle();
    match window.label() {
        MAIN => match main_close(is_visible(app, PET)) {
            MainClose::Hide => {
                api.prevent_close();
                let _ = window.hide();
            }
            MainClose::Quit => app.exit(0),
        },
        PET => {
            api.prevent_close();
            set_shown(app, false);
        }
        _ => {}
    }
}

fn is_visible<R: Runtime>(app: &AppHandle<R>, label: &str) -> bool {
    app.get_webview_window(label)
        .and_then(|window| window.is_visible().ok())
        .unwrap_or(false)
}

/// Brings the main window to the front, from hidden or minimized.
pub fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(main) = app.get_webview_window(MAIN) {
        let _ = main.show();
        let _ = main.unminimize();
        let _ = main.set_focus();
    }
}

fn set_shown<R: Runtime>(app: &AppHandle<R>, shown: bool) {
    let Some(pet) = app.get_webview_window(PET) else {
        return;
    };
    if shown {
        let _ = pet.show();
    } else {
        let _ = pet.hide();
        if shows_main_after_hiding_pet(is_visible(app, MAIN)) {
            show_main(app);
        }
    }
    let _ = app.emit(SHOWN_EVENT, shown);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn closing_the_main_window_hides_it_only_while_the_pet_is_shown() {
        assert_eq!(main_close(true), MainClose::Hide);
        assert_eq!(main_close(false), MainClose::Quit);
    }

    #[test]
    fn hiding_the_pet_brings_back_a_hidden_main_window() {
        assert!(shows_main_after_hiding_pet(false));
        assert!(!shows_main_after_hiding_pet(true));
    }
}
