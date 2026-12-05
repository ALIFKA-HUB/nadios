use windows_sys::Win32::System::SystemInformation::GetTickCount;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};

/// Returns the elapsed seconds since the last user keyboard or mouse input.
pub fn user_idle_seconds() -> u64 {
    unsafe {
        let mut info = LASTINPUTINFO {
            cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32,
            dwTime: 0,
        };
        if GetLastInputInfo(&mut info) == 0 {
            return 0;
        }
        let now_ticks = GetTickCount();
        let elapsed_ms = now_ticks.wrapping_sub(info.dwTime) as u64;
        elapsed_ms / 1000
    }
}
