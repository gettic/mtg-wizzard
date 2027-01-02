//! The window comes back with the size and the place you gave it. It's written down when you leave it or close it.

use std::{fs, path::PathBuf, sync::Mutex};

use tauri::{AppHandle, Manager, PhysicalPosition, Window};

#[derive(Clone, Copy, PartialEq, serde::Serialize, serde::Deserialize)]
struct Frame {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
    /// Filling the whole screen. The rest is then the size it goes back to.
    full: bool,
}

static NOW: Mutex<Option<Frame>> = Mutex::new(None);
static KEPT: Mutex<Option<Frame>> = Mutex::new(None);

fn file(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_config_dir().ok()?.join("window.json"))
}

/// The window starts hidden, so you don't see it jump. Whatever goes wrong here, it has to be shown.
pub fn open(app: &AppHandle) {
    let Some(window) = app.get_window("main") else {
        return;
    };
    let kept: Option<Frame> = file(app)
        .and_then(|f| fs::read(f).ok())
        .and_then(|t| serde_json::from_slice(&t).ok());
    if let Some(f) = kept.filter(|f| f.width >= 300 && f.height >= 200) {
        // The top has to be on a screen that's still there, or you couldn't take hold of it.
        let (x, y) = (f.x + f.width as i32 / 2, f.y + 16);
        let seen = window
            .available_monitors()
            .unwrap_or_default()
            .iter()
            .any(|m| {
                let (at, size) = (m.position(), m.size());
                x >= at.x
                    && x < at.x + size.width as i32
                    && y >= at.y
                    && y < at.y + size.height as i32
            });
        if seen {
            let _ = window.set_position(PhysicalPosition::new(f.x, f.y));
            #[cfg(windows)]
            crate::edge::resize(app, f.width, f.height);
            #[cfg(not(windows))]
            let _ = window.set_size(tauri::PhysicalSize::new(f.width, f.height));
            *NOW.lock().unwrap() = Some(f);
            *KEPT.lock().unwrap() = Some(f);
        }
    }
    // Without a size from before, it's the one the program starts with. Otherwise a window that's maximized right away has no size to go back to.
    let mut now = NOW.lock().unwrap();
    if now.is_none() {
        *now = frame(&window, false);
    }
    drop(now);
    if kept.is_some_and(|f| f.full) {
        let _ = window.maximize();
    }
    let _ = window.show();
    let _ = window.set_focus();
}

fn frame(window: &Window, full: bool) -> Option<Frame> {
    let (at, size) = (window.outer_position().ok()?, window.inner_size().ok()?);
    Some(Frame {
        x: at.x,
        y: at.y,
        width: size.width,
        height: size.height,
        full,
    })
}

pub fn changed(window: &Window) {
    if window.is_minimized().unwrap_or(true) || !window.is_visible().unwrap_or(false) {
        return;
    }
    #[cfg(windows)]
    let full = crate::edge::full(window.app_handle());
    #[cfg(not(windows))]
    let full = window.is_maximized().unwrap_or(false);
    let Some(new) = frame(window, full) else {
        return;
    };
    let mut now = NOW.lock().unwrap();
    *now = Some(match *now {
        Some(before) if full => Frame { full, ..before },
        _ => new,
    });
}

pub fn keep(app: &AppHandle) {
    let now = *NOW.lock().unwrap();
    let mut kept = KEPT.lock().unwrap();
    if now.is_none() || now == *kept {
        return;
    }
    if let (Some(file), Ok(text)) = (file(app), serde_json::to_vec(&now)) {
        let _ = file.parent().map(fs::create_dir_all);
        if fs::write(file, text).is_ok() {
            *kept = now;
        }
    }
}
