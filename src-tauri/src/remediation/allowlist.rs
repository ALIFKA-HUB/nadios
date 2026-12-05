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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_killing_windows_critical_processes_and_self() {
        assert!(is_protected_process(0, "System Idle Process"));
        assert!(is_protected_process(4, "System"));
        assert!(is_protected_process(std::process::id(), "nadios.exe"));
        assert!(is_protected_process(612, "csrss.exe"));
        assert!(is_protected_process(880, "LSASS.EXE"));
        assert!(is_protected_process(1240, "svchost.exe"));
        assert!(is_protected_process(1500, "explorer.exe"));
        assert!(!is_protected_process(4242, "updater_foreign.exe"));
    }

    #[test]
    fn protects_critical_executable_paths() {
        assert!(is_protected_exe_path(
            r"C:\Windows\System32\svchost.exe",
            "svchost.exe"
        ));
        assert!(is_protected_exe_path(
            r"C:\Windows\explorer.exe",
            "explorer.exe"
        ));
        assert!(!is_protected_exe_path(
            r"C:\Users\Operator\Downloads\updater.exe",
            "updater.exe"
        ));
    }
}

