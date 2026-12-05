const PROTECTED_NAMES: &[&str] = &[
    "system",
    "system idle process",
    "registry",
    "memcompression",
    "smss.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "lsm.exe",
    "svchost.exe",
    "fontdrvhost.exe",
    "winlogon.exe",
    "dwm.exe",
    "sihost.exe",
    "taskhostw.exe",
    "explorer.exe",
    "ctfmon.exe",
    "audiodg.exe",
    "spoolsv.exe",
    "msmpeng.exe",
    "securityhealthservice.exe",
    "nadios.exe",
];

/// Returns true if terminating or blocking this PID/process name could destabilize Windows or NadiOS itself.
pub fn is_protected_process(pid: u32, name: &str) -> bool {
    if pid == 0 || pid == 4 || pid == std::process::id() {
        return true;
    }
    let normalized = name.trim().to_ascii_lowercase();
    PROTECTED_NAMES.contains(&normalized.as_str())
}

/// Checks both executable filename and `\Windows\System32\` residency for critical system binaries.
pub fn is_protected_exe_path(exe_path: &str, process_name: &str) -> bool {
    let lower_name = process_name.trim().to_ascii_lowercase();
    if PROTECTED_NAMES.contains(&lower_name.as_str()) {
        return true;
    }
    let lower_path = exe_path.trim().to_ascii_lowercase();
    let base_name = lower_path
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or(lower_path.as_str());
    if PROTECTED_NAMES.contains(&base_name) {
        return true;
    }
    lower_path.contains(r"\windows\system32\") && PROTECTED_NAMES.contains(&base_name)
}
