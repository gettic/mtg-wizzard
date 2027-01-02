//! The top bar of the window is ours: main.js draws it on our own page, so it's there without a server too.
//! The other edges stay real Windows ones, with their shadow, and everything a person does with the bar is given to
//! Windows as if it were its own. So moving, snapping, double clicks, the choices over the maximize button and the keyboard
//! work as everywhere else. Right-click it, or press Alt and the space bar, for the page with your server's address:
//! that always works, also when your server doesn't.

use std::{
    ffi::c_void,
    ptr::{null, null_mut},
    sync::{
        atomic::{AtomicIsize, AtomicUsize, Ordering::Relaxed},
        mpsc::{channel, Sender},
        Mutex, OnceLock,
    },
};

use tauri::{AppHandle, Emitter, Manager};

type Handle = *mut c_void;
type Listener = unsafe extern "system" fn(Handle, u32, usize, isize, usize, usize) -> isize;

#[repr(C)]
#[derive(Clone, Copy, Default)]
struct Area {
    left: i32,
    top: i32,
    right: i32,
    bottom: i32,
}
#[repr(C)]
struct Point {
    x: i32,
    y: i32,
}
#[repr(C)]
struct Class {
    style: u32,
    listener: unsafe extern "system" fn(Handle, u32, usize, isize) -> isize,
    extra: [i32; 2],
    program: Handle,
    icon: Handle,
    cursor: Handle,
    brush: Handle,
    menu: *const u16,
    name: *const u16,
}
#[repr(C)]
struct Track {
    size: u32,
    flags: u32,
    window: Handle,
    time: u32,
}
#[repr(C)]
struct Taskbar {
    size: u32,
    window: Handle,
    message: u32,
    edge: u32,
    area: Area,
    more: isize,
}

#[link(name = "dwmapi")]
extern "system" {
    fn DwmSetWindowAttribute(window: Handle, what: u32, value: *const c_void, size: u32) -> i32;
}
#[link(name = "user32")]
extern "system" {
    fn GetSystemMenu(window: Handle, revert: i32) -> Handle;
    fn AppendMenuW(menu: Handle, flags: u32, id: usize, text: *const u16) -> i32;
    fn RegisterClassW(class: *const Class) -> u16;
    fn CreateWindowExW(
        more: u32,
        class: *const u16,
        name: *const u16,
        style: u32,
        x: i32,
        y: i32,
        w: i32,
        h: i32,
        parent: Handle,
        menu: Handle,
        program: Handle,
        data: *const c_void,
    ) -> Handle;
    fn DefWindowProcW(window: Handle, message: u32, w: usize, l: isize) -> isize;
    fn SendMessageW(window: Handle, message: u32, w: usize, l: isize) -> isize;
    fn PostMessageW(window: Handle, message: u32, w: usize, l: isize) -> i32;
    fn SetLayeredWindowAttributes(window: Handle, color: u32, alpha: u8, flags: u32) -> i32;
    fn SetWindowPos(
        window: Handle,
        after: Handle,
        x: i32,
        y: i32,
        w: i32,
        h: i32,
        flags: u32,
    ) -> i32;
    fn GetClientRect(window: Handle, area: *mut Area) -> i32;
    fn GetWindowRect(window: Handle, area: *mut Area) -> i32;
    fn ScreenToClient(window: Handle, point: *mut Point) -> i32;
    fn GetDpiForWindow(window: Handle) -> u32;
    fn GetSystemMetricsForDpi(what: i32, dpi: u32) -> i32;
    fn IsZoomed(window: Handle) -> i32;
    fn TrackMouseEvent(track: *mut Track) -> i32;
    fn LoadCursorW(program: Handle, name: *const u16) -> Handle;
}
#[link(name = "shell32")]
extern "system" {
    fn SHAppBarMessage(message: u32, taskbar: *mut Taskbar) -> usize;
}
#[link(name = "kernel32")]
extern "system" {
    fn LoadLibraryExW(name: *const u16, file: Handle, flags: u32) -> Handle;
    fn GetProcAddress(library: Handle, name: *const u8) -> Handle;
}
#[link(name = "comctl32")]
extern "system" {
    fn SetWindowSubclass(window: Handle, listener: Listener, id: usize, data: usize) -> i32;
    fn DefSubclassProc(window: Handle, message: u32, w: usize, l: isize) -> isize;
}

/// As high as Windows' own, and a whole number of dots at 125, 150 and 175 %. The same numbers are in style.css.
pub const HEIGHT: f64 = 32.0;
const BUTTON: f64 = 46.0;

// What Windows calls the parts of a window
const CAPTION: usize = 2;
const SMALLER: usize = 8;
const BIGGER: usize = 9;
const TOP: usize = 12;
const TOP_LEFT: usize = 13;
const TOP_RIGHT: usize = 14;
const CLOSE: usize = 20;

const SYSTEM_COMMAND: u32 = 0x0112;
const POPUP_MENU: u32 = 0x0313; // what the taskbar sends for the menu of a window
const LINE: u32 = 0x0800;
const SERVER: usize = 0x0110; // Windows uses the last four bits, and everything from 0xF000
const STAY: u32 = 0x0001 | 0x0002 | 0x0004 | 0x0010; // not another size, place or order, and not in front

static APP: OnceLock<AppHandle> = OnceLock::new();
static BAR: AtomicIsize = AtomicIsize::new(0);
static OVER: AtomicUsize = AtomicUsize::new(0);
static DOWN: AtomicUsize = AtomicUsize::new(0);
static ACTIVE: AtomicUsize = AtomicUsize::new(1);

/// How the bar looks now. The page draws it.
#[derive(Clone, PartialEq, serde::Serialize)]
pub struct Look {
    over: &'static str,
    down: bool,
    full: bool,
    active: bool,
}
static TELL: OnceLock<Mutex<Sender<Look>>> = OnceLock::new();

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain([0]).collect()
}
fn main_window(app: &AppHandle) -> Option<Handle> {
    Some(app.get_window("main")?.hwnd().ok()?.0 as Handle)
}
unsafe fn scale(window: Handle) -> f64 {
    f64::from(GetDpiForWindow(window).max(96)) / 96.0
}
/// How thick the edge is that you pull to make the window another size.
unsafe fn thick(window: Handle) -> i32 {
    let dpi = GetDpiForWindow(window).max(96);
    GetSystemMetricsForDpi(33, dpi) + GetSystemMetricsForDpi(92, dpi)
}

pub fn dress(app: &AppHandle) {
    let Some(window) = main_window(app) else {
        return;
    };
    let _ = APP.set(app.clone());
    // One after the other, so the page always ends with the newest.
    let (sender, looks) = channel::<Look>();
    let _ = TELL.set(Mutex::new(sender));
    let page = app.clone();
    std::thread::spawn(move || {
        let mut last = None;
        for look in looks {
            if last.as_ref() != Some(&look) {
                let _ = page.emit_to("main", "bar", &look);
                last = Some(look);
            }
        }
    });
    // The thin line around the window, as blue, green and red. Windows 10 doesn't know it.
    let line = 0x0020_222cu32;
    unsafe {
        dark_menus();
        DwmSetWindowAttribute(window, 34, (&line as *const u32).cast(), 4);
        let menu = GetSystemMenu(window, 0);
        if !menu.is_null() {
            AppendMenuW(menu, LINE, 0, null());
            AppendMenuW(menu, 0, SERVER, wide("Change server").as_ptr());
        }
        SetWindowSubclass(window, listen, 1, 0);
        // An empty window on top of our drawn bar. It only tells Windows what is where.
        let name = wide("DeckbeardBar");
        RegisterClassW(&Class {
            style: 0x0008, // double clicks
            listener: touched,
            extra: [0; 2],
            program: null_mut(),
            icon: null_mut(),
            cursor: LoadCursorW(null_mut(), 32512 as *const u16),
            brush: null_mut(),
            menu: null(),
            name: name.as_ptr(),
        });
        let bar = CreateWindowExW(
            0x0008_0000 | 0x0020_0000,
            name.as_ptr(),
            null(),
            0x4000_0000,
            0,
            0,
            0,
            0,
            window,
            null_mut(),
            null_mut(),
            null(),
        );
        if !bar.is_null() {
            SetLayeredWindowAttributes(bar, 0, 255, 2);
            BAR.store(bar as isize, Relaxed);
        }
        SetWindowPos(window, null_mut(), 0, 0, 0, 0, STAY | 0x0020);
        arrange(window);
    }
}

/// The menu of the window in dark colors too. Windows has no official way, so without it the menu stays light.
unsafe fn dark_menus() {
    let library = LoadLibraryExW(wide("uxtheme.dll").as_ptr(), null_mut(), 0x0800); // only Windows' own
    if library.is_null() {
        return;
    }
    let (mode, fresh) = (
        GetProcAddress(library, 135 as *const u8),
        GetProcAddress(library, 136 as *const u8),
    );
    if !mode.is_null() && !fresh.is_null() {
        let mode: extern "system" fn(i32) -> i32 = std::mem::transmute(mode);
        let fresh: extern "system" fn() = std::mem::transmute(fresh);
        mode(2); // always dark
        fresh();
    }
}

/// Puts the empty window over the bar, in front of the pages.
unsafe fn arrange(window: Handle) {
    let bar = BAR.load(Relaxed) as Handle;
    let mut inside = Area::default();
    if bar.is_null() || GetClientRect(window, &mut inside) == 0 {
        return;
    }
    SetWindowPos(
        bar,
        null_mut(),
        0,
        0,
        inside.right,
        (HEIGHT * scale(window)).round() as i32,
        0x0010 | 0x0040,
    );
}
pub fn on_top(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        unsafe { arrange(window) };
    }
}

/// The size of what's inside. Tauri would add room for the bar of Windows, and the window would grow at each start.
/// Filling the whole screen, asked from Windows itself. While a window grows, is_maximized() still says no.
pub fn full(app: &AppHandle) -> bool {
    main_window(app).is_some_and(|window| unsafe { IsZoomed(window) } != 0)
}

pub fn resize(app: &AppHandle, width: u32, height: u32) {
    let Some(window) = main_window(app) else {
        return;
    };
    let (mut all, mut inside) = (Area::default(), Area::default());
    unsafe {
        if GetWindowRect(window, &mut all) != 0 && GetClientRect(window, &mut inside) != 0 {
            let (w, h) = (
                all.right - all.left - inside.right,
                all.bottom - all.top - inside.bottom,
            );
            SetWindowPos(
                window,
                null_mut(),
                0,
                0,
                width as i32 + w,
                height as i32 + h,
                0x0002 | 0x0004 | 0x0010,
            );
        }
    }
}

fn look(window: Handle) {
    let over = match OVER.load(Relaxed) {
        SMALLER => "small",
        BIGGER => "big",
        CLOSE => "close",
        _ => "",
    };
    let now = Look {
        over,
        down: DOWN.load(Relaxed) != 0 && DOWN.load(Relaxed) == OVER.load(Relaxed),
        full: unsafe { IsZoomed(window) != 0 },
        active: ACTIVE.load(Relaxed) != 0,
    };
    if let Some(tell) = TELL.get() {
        let _ = tell.lock().unwrap().send(now);
    }
}
/// For the page, when it has just opened.
#[tauri::command]
pub fn bar_look(app: AppHandle) {
    if let Some(window) = main_window(&app) {
        look(window);
    }
}
/// The buttons, for who can't use a mouse, such as with a screen reader.
#[tauri::command]
pub fn bar_button(app: AppHandle, what: String) {
    let part = match what.as_str() {
        "small" => SMALLER,
        "big" => BIGGER,
        "close" => CLOSE,
        _ => return,
    };
    if let Some(window) = main_window(&app) {
        unsafe { press(window, part) };
    }
}
unsafe fn press(window: Handle, part: usize) {
    let command = match part {
        SMALLER => 0xF020,
        BIGGER if IsZoomed(window) != 0 => 0xF120,
        BIGGER => 0xF030,
        _ => 0xF060,
    };
    PostMessageW(window, SYSTEM_COMMAND, command, 0);
}

/// Which part of the window is here?
unsafe fn part(bar: Handle, window: Handle, l: isize) -> usize {
    let mut at = Point {
        x: l as i16 as i32,
        y: (l >> 16) as i16 as i32,
    };
    let mut area = Area::default();
    ScreenToClient(bar, &mut at);
    GetClientRect(bar, &mut area);
    let (scale, edge) = (
        scale(window),
        if IsZoomed(window) != 0 {
            0
        } else {
            thick(window)
        },
    );
    let button = ((f64::from(area.right - at.x) / scale) / BUTTON) as i32;
    // Over the buttons the edge is thinner, so you don't miss them.
    if at.y < if button < 3 { edge / 2 } else { edge } {
        return if at.x < edge * 2 {
            TOP_LEFT
        } else if at.x >= area.right - edge {
            TOP_RIGHT
        } else {
            TOP
        };
    }
    match button {
        0 => CLOSE,
        1 => BIGGER,
        2 => SMALLER,
        _ => CAPTION,
    }
}

/// What happens on the bar.
unsafe extern "system" fn touched(bar: Handle, message: u32, w: usize, l: isize) -> isize {
    let Some(window) = APP.get().and_then(main_window) else {
        return DefWindowProcW(bar, message, w, l);
    };
    let button = matches!(w, SMALLER | BIGGER | CLOSE);
    match message {
        0x0084 => return part(bar, window, l) as isize,
        // moving
        0x00A0 => {
            if OVER.swap(if button { w } else { 0 }, Relaxed) != if button { w } else { 0 } {
                look(window);
            }
            TrackMouseEvent(&mut Track {
                size: size_of::<Track>() as u32,
                flags: 0x2 | 0x10,
                window: bar,
                time: 0,
            });
            if !button {
                return SendMessageW(window, message, w, l);
            }
        }
        // gone
        0x02A2 | 0x02A3 => {
            OVER.store(0, Relaxed);
            DOWN.store(0, Relaxed);
            look(window);
        }
        // down, also the second of a double click
        0x00A1 | 0x00A3 => {
            if !button {
                return SendMessageW(window, message, w, l);
            }
            DOWN.store(w, Relaxed);
            look(window);
            return 0;
        }
        // up
        0x00A2 => {
            if !button {
                return SendMessageW(window, message, w, l);
            }
            if DOWN.swap(0, Relaxed) == w {
                OVER.store(0, Relaxed); // the button goes somewhere else, or the window does
                press(window, w);
            }
            look(window);
            return 0;
        }
        // the other mouse button: the same menu as with Alt and the space bar
        0x00A4 | 0x00A6 => return 0,
        0x00A5 => {
            if !button {
                PostMessageW(window, POPUP_MENU, 0, l);
            }
            return 0;
        }
        _ => {}
    }
    DefWindowProcW(bar, message, w, l)
}

/// What happens to the whole window.
unsafe extern "system" fn listen(
    window: Handle,
    message: u32,
    w: usize,
    l: isize,
    _id: usize,
    _data: usize,
) -> isize {
    match message {
        SYSTEM_COMMAND if w & 0xFFF0 == SERVER => {
            if let Some(app) = APP.get().cloned() {
                tauri::async_runtime::spawn(async move { crate::server::home(&app) });
            }
            return 0;
        }
        // Windows says how much room is left inside its edges. We take the top back.
        0x0083 if w != 0 => {
            let area = l as *mut Area;
            let top = (*area).top;
            let answer = DefSubclassProc(window, message, w, l);
            (*area).top = top;
            if IsZoomed(window) != 0 {
                (*area).top += thick(window); // a full window sticks out a bit over the edge of the screen
                hidden_taskbar(&mut *area);
            }
            return answer;
        }
        // The size, and another screen with another scale: there Windows says which size fits.
        0x0005 | 0x02E0 => {
            let answer = DefSubclassProc(window, message, w, l);
            if message == 0x02E0 && l != 0 {
                let to = *(l as *const Area);
                SetWindowPos(
                    window,
                    null_mut(),
                    to.left,
                    to.top,
                    to.right - to.left,
                    to.bottom - to.top,
                    0x0004 | 0x0010,
                );
            }
            arrange(window);
            look(window);
            return answer;
        }
        0x0086 => {
            ACTIVE.store(w & 1, Relaxed);
            look(window);
        }
        _ => {}
    }
    DefSubclassProc(window, message, w, l)
}

/// A taskbar that hides itself needs a few free dots at its side, or it never comes back over a full window.
unsafe fn hidden_taskbar(area: &mut Area) {
    for edge in 0..4u32 {
        let mut bar = Taskbar {
            size: size_of::<Taskbar>() as u32,
            window: null_mut(),
            message: 0,
            edge,
            area: *area,
            more: 0,
        };
        if SHAppBarMessage(0xB, &mut bar) != 0 {
            match edge {
                0 => area.left += 2,
                1 => area.top += 2,
                2 => area.right -= 2,
                _ => area.bottom -= 2,
            }
        }
    }
}
